import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { canReadCategory, type BoardCategory } from '@/lib/board';

interface PostRow extends RowDataPacket {
  id: number;
  user_id: number;
  category: BoardCategory;
  title: string;
  content: string;
  file_url: string | null;
  file_name: string | null;
  views: number;
  created_at: string;
  author_name: string;
  author_role: string;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const postId = Number(id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return NextResponse.json({ error: '유효하지 않은 게시글 ID입니다.' }, { status: 400 });
    }

    const [rows] = await pool.query<PostRow[]>(
      `SELECT p.id, p.author_id AS user_id, p.category, p.title, p.content, p.file_url, p.file_name,
              p.view_count AS views, p.created_at, u.name AS author_name, u.role AS author_role
       FROM posts p
       JOIN users u ON p.author_id = u.id
       WHERE p.id = ?`,
      [postId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 });
    }

    const post = rows[0];
    if (!canReadCategory(user.role, post.category)) {
      return NextResponse.json(
        { error: '해당 게시글을 열람할 권한이 없습니다.' },
        { status: 403 }
      );
    }

    await pool.query('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [postId]);

    return NextResponse.json(
      { post: { ...post, views: post.views + 1 } },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET /api/posts/[id] error:', error);
    return NextResponse.json(
      { error: '게시글을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const postId = Number(id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return NextResponse.json({ error: '유효하지 않은 게시글 ID입니다.' }, { status: 400 });
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT author_id AS user_id FROM posts WHERE id = ?',
      [postId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (rows[0].user_id !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json({ error: '수정 권한이 없습니다.' }, { status: 403 });
    }

    const body = await request.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    const fileUrl = typeof body.file_url === 'string' ? body.file_url.trim() || null : null;
    const fileName = typeof body.file_name === 'string' ? body.file_name.trim() || null : null;

    if (!title || !content) {
      return NextResponse.json(
        { error: '제목과 내용을 모두 입력해 주세요.' },
        { status: 400 }
      );
    }

    await pool.query<ResultSetHeader>(
      'UPDATE posts SET title = ?, content = ?, file_url = ?, file_name = ? WHERE id = ?',
      [title, content, fileUrl, fileName, postId]
    );

    return NextResponse.json({ message: '게시글이 수정되었습니다.' }, { status: 200 });
  } catch (error) {
    console.error('PATCH /api/posts/[id] error:', error);
    return NextResponse.json(
      { error: '게시글 수정 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const postId = Number(id);
    if (!Number.isInteger(postId) || postId <= 0) {
      return NextResponse.json({ error: '유효하지 않은 게시글 ID입니다.' }, { status: 400 });
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT author_id AS user_id FROM posts WHERE id = ?',
      [postId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (rows[0].user_id !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json({ error: '삭제 권한이 없습니다.' }, { status: 403 });
    }

    await pool.query('DELETE FROM posts WHERE id = ?', [postId]);

    return NextResponse.json({ message: '게시글이 삭제되었습니다.' }, { status: 200 });
  } catch (error) {
    console.error('DELETE /api/posts/[id] error:', error);
    return NextResponse.json(
      { error: '게시글 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
