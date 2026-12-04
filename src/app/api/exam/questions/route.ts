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
    if (user.role === 'PENDING') {
      return NextResponse.json({ error: '관리자 승인 후 이용 가능합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const examType = searchParams.get('type') === 'ASSO' ? 'ASSO' : 'BASIC';
    const roundParam = searchParams.get('round');

    if (examType === 'ASSO' && user.role === 'BASIC') {
      return NextResponse.json(
        { error: 'AICE Associate 모의고사는 ASSO 이상 등급만 응시할 수 있습니다.' },
        { status: 403 }
      );
    }

    const isAdmin = user.role === 'ADMIN';
    const columns = isAdmin
      ? 'id, exam_type, round_num, question_num, question_text, code_snippet, options, correct_answer, explanation, created_at'
      : 'id, exam_type, round_num, question_num, question_text, code_snippet, options';

    const params: (string | number)[] = [examType];
    let roundClause = '';
    if (roundParam && roundParam !== 'all') {
      const roundNum = Number(roundParam);
      if (Number.isInteger(roundNum) && roundNum > 0) {
        roundClause = 'AND round_num = ?';
        params.push(roundNum);
      }
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ${columns}
       FROM exam_questions
       WHERE exam_type = ? ${roundClause}
       ORDER BY round_num ASC, question_num ASC, id ASC`,
      params
    );

    const questions = rows.map((row) => ({
      ...row,
      options:
        typeof row.options === 'string' ? JSON.parse(row.options) : row.options ?? [],
    }));

    return NextResponse.json({ questions }, { status: 200 });
  } catch (error) {
    console.error('GET /api/exam/questions error:', error);
    return NextResponse.json(
      { error: '문항을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
