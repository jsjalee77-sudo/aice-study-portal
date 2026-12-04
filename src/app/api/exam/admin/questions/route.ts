import { NextRequest, NextResponse } from 'next/server';
import type { ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

interface QuestionInput {
  exam_type: 'BASIC' | 'ASSO';
  round_num?: number;
  question_num: number;
  question_text: string;
  code_snippet?: string | null;
  options: string[];
  correct_answer: string;
  explanation?: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const body = await request.json();
    const items: QuestionInput[] = Array.isArray(body)
      ? body
      : Array.isArray(body.questions)
        ? body.questions
        : [body];

    if (items.length === 0) {
      return NextResponse.json({ error: '등록할 문항이 없습니다.' }, { status: 400 });
    }

    let insertedCount = 0;
    for (const item of items) {
      const examType = item.exam_type === 'ASSO' ? 'ASSO' : 'BASIC';
      const roundNum = Number(item.round_num) || 1;
      const questionNum = Number(item.question_num) || insertedCount + 1;
      const questionText = String(item.question_text ?? '').trim();
      const codeSnippet = item.code_snippet ? String(item.code_snippet) : null;
      const options = Array.isArray(item.options) ? item.options : [];
      const correctAnswer = String(item.correct_answer ?? '').trim();
      const explanation = item.explanation ? String(item.explanation) : null;

      if (!questionText || options.length < 2 || !correctAnswer) {
        return NextResponse.json(
          { error: `문항 ${questionNum}번의 필수 항목(문제, 보기 2개 이상, 정답)이 누락되었습니다.` },
          { status: 400 }
        );
      }

      await pool.query<ResultSetHeader>(
        `INSERT INTO exam_questions
         (exam_type, round_num, question_num, question_text, code_snippet, options, correct_answer, explanation)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          examType,
          roundNum,
          questionNum,
          questionText,
          codeSnippet,
          JSON.stringify(options),
          correctAnswer,
          explanation,
        ]
      );
      insertedCount += 1;
    }

    return NextResponse.json(
      { message: `${insertedCount}개의 문항이 등록되었습니다.`, count: insertedCount },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/exam/admin/questions error:', error);
    return NextResponse.json(
      { error: '문항 등록 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: '유효하지 않은 문항 ID입니다.' }, { status: 400 });
    }

    await pool.query('DELETE FROM exam_questions WHERE id = ?', [id]);

    return NextResponse.json({ message: '문항이 삭제되었습니다.' }, { status: 200 });
  } catch (error) {
    console.error('DELETE /api/exam/admin/questions error:', error);
    return NextResponse.json(
      { error: '문항 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
