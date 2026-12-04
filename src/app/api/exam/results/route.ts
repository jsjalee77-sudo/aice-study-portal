import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get('id');

    if (idParam) {
      const resultId = Number(idParam);
      if (!Number.isInteger(resultId) || resultId <= 0) {
        return NextResponse.json({ error: '유효하지 않은 결과 ID입니다.' }, { status: 400 });
      }

      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT r.id, r.user_id, r.exam_type, r.round_num, r.score, r.total_questions,
                r.wrong_questions, r.taken_at, u.name AS user_name
         FROM exam_results r
         JOIN users u ON r.user_id = u.id
         WHERE r.id = ?`,
        [resultId]
      );

      if (rows.length === 0) {
        return NextResponse.json({ error: '응시 결과를 찾을 수 없습니다.' }, { status: 404 });
      }

      const record = rows[0];
      if (record.user_id !== user.id && user.role !== 'ADMIN') {
        return NextResponse.json({ error: '열람 권한이 없습니다.' }, { status: 403 });
      }

      return NextResponse.json(
        {
          result: {
            ...record,
            wrong_questions:
              typeof record.wrong_questions === 'string'
                ? JSON.parse(record.wrong_questions)
                : record.wrong_questions ?? [],
          },
        },
        { status: 200 }
      );
    }

    const [myResults] = await pool.query<RowDataPacket[]>(
      `SELECT id, exam_type, round_num, score, total_questions, taken_at
       FROM exam_results
       WHERE user_id = ?
       ORDER BY taken_at DESC`,
      [user.id]
    );

    let allResults: RowDataPacket[] = [];
    if (user.role === 'ADMIN') {
      const [adminRows] = await pool.query<RowDataPacket[]>(
        `SELECT r.id, r.user_id, u.name AS user_name, u.email AS user_email,
                r.exam_type, r.round_num, r.score, r.total_questions, r.taken_at
         FROM exam_results r
         JOIN users u ON r.user_id = u.id
         ORDER BY r.taken_at DESC
         LIMIT 50`
      );
      allResults = adminRows;
    }

    return NextResponse.json({ myResults, allResults }, { status: 200 });
  } catch (error) {
    console.error('GET /api/exam/results error:', error);
    return NextResponse.json(
      { error: '응시 이력을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
