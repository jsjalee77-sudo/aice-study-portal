import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { canReadCategory, type BoardCategory } from '@/lib/board';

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

    const [postRows] = await pool.query<RowDataPacket[]>(
      'SELECT category FROM posts WHERE id = ?',
      [postId]
    );
    if (postRows.length === 0) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (!canReadCategory(user.role, postRows[0].category as BoardCategory)) {
      return NextResponse.json(
        { error: '댓글을 열람할 권한이 없습니다.' },
        { status: 403 }
      );
    }

    const [comments] = await pool.query<RowDataPacket[]>(
      `SELECT c.id, c.post_id, c.author_id AS user_id, c.content, c.created_at,
              u.name AS author_name, u.role AS author_role
       FROM comments c
       JOIN users u ON c.author_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
      [postId]
    );

    return NextResponse.json({ comments }, { status: 200 });
  } catch (error) {
    console.error('GET /api/posts/[id]/comments error:', error);
    return NextResponse.json(
      { error: '댓글을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(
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

    const [postRows] = await pool.query<RowDataPacket[]>(
      'SELECT category FROM posts WHERE id = ?',
      [postId]
    );
    if (postRows.length === 0) {
      return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (!canReadCategory(user.role, postRows[0].category as BoardCategory)) {
      return NextResponse.json(
        { error: '댓글을 작성할 권한이 없습니다.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const content = typeof body.content === 'string' ? body.content.trim() : '';

    if (!content) {
      return NextResponse.json({ error: '댓글 내용을 입력해 주세요.' }, { status: 400 });
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO comments (post_id, author_id, content) VALUES (?, ?, ?)',
      [postId, user.id, content]
    );

    return NextResponse.json(
      {
        message: '댓글이 등록되었습니다.',
        comment: {
          id: result.insertId,
          post_id: postId,
          user_id: user.id,
          content,
          created_at: new Date().toISOString(),
          author_name: user.name,
          author_role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/posts/[id]/comments error:', error);
    return NextResponse.json(
      { error: '댓글 등록 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
