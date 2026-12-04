import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import {
  canReadCategory,
  canWriteCategory,
  isValidCategory,
} from '@/lib/board';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }
    if (user.role === 'PENDING') {
      return NextResponse.json({ error: '관리자 승인 후 이용 가능합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get('category') || '';
    const q = (searchParams.get('q') || '').trim();

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (categoryParam) {
      if (!isValidCategory(categoryParam)) {
        return NextResponse.json({ error: '유효하지 않은 카테고리입니다.' }, { status: 400 });
      }
      if (!canReadCategory(user.role, categoryParam)) {
        return NextResponse.json(
          { error: '해당 카테고리를 열람할 권한이 없습니다.' },
          { status: 403 }
        );
      }
      conditions.push('p.category = ?');
      params.push(categoryParam);
    } else if (user.role === 'BASIC') {
      conditions.push("p.category != 'ASSO_DATA'");
    }

    if (q) {
      conditions.push('(p.title LIKE ? OR p.content LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.id, p.author_id AS user_id, p.category, p.title, p.file_url, p.file_name,
              p.view_count AS views, p.created_at,
              u.name AS author_name, u.role AS author_role
       FROM posts p
       JOIN users u ON p.author_id = u.id
       ${whereClause}
       ORDER BY p.created_at DESC`,
      params
    );

    return NextResponse.json({ posts: rows }, { status: 200 });
  } catch (error) {
    console.error('GET /api/posts error:', error);
    return NextResponse.json(
      {
        error: '게시글 목록을 불러오는 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const body = await request.json();
    const category = typeof body.category === 'string' ? body.category : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    const fileUrl = typeof body.file_url === 'string' ? body.file_url.trim() || null : null;
    const fileName = typeof body.file_name === 'string' ? body.file_name.trim() || null : null;

    if (!isValidCategory(category)) {
      return NextResponse.json({ error: '유효하지 않은 카테고리입니다.' }, { status: 400 });
    }

    if (!canWriteCategory(user.role, category)) {
      return NextResponse.json(
        { error: '해당 카테고리에 글을 작성할 권한이 없습니다.' },
        { status: 403 }
      );
    }

    if (!title || !content) {
      return NextResponse.json(
        { error: '제목과 내용을 모두 입력해 주세요.' },
        { status: 400 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO posts (author_id, category, title, content, file_url, file_name)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, category, title, content, fileUrl, fileName]
    );

    return NextResponse.json(
      { message: '게시글이 등록되었습니다.', id: result.insertId },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/posts error:', error);
    return NextResponse.json(
      {
        error: '게시글 등록 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
