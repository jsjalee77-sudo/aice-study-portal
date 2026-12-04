import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

interface QuestionRow extends RowDataPacket {
  id: number;
  question_num: number;
  question_text: string;
  options: string | string[];
  correct_answer: string;
  explanation: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }
    if (user.role === 'PENDING') {
      return NextResponse.json({ error: '관리자 승인 후 이용 가능합니다.' }, { status: 403 });
    }

    const body = await request.json();
    const examType = body.exam_type === 'ASSO' ? 'ASSO' : 'BASIC';
    const roundNum = Number(body.round_num) || 1;
    const answers: Record<string, string> = body.answers ?? {};

    if (examType === 'ASSO' && user.role === 'BASIC') {
      return NextResponse.json(
        { error: 'AICE Associate 모의고사는 ASSO 이상 등급만 응시할 수 있습니다.' },
        { status: 403 }
      );
    }

    const [rows] = await pool.query<QuestionRow[]>(
      `SELECT id, question_num, question_text, options, correct_answer, explanation
       FROM exam_questions
       WHERE exam_type = ? AND round_num = ?
       ORDER BY question_num ASC, id ASC`,
      [examType, roundNum]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: '해당 회차의 모의고사 문항이 존재하지 않습니다.' },
        { status: 404 }
      );
    }

    let correctCount = 0;
    const wrongQuestions: {
      question_id: number;
      question_num: number;
      question_text: string;
      selected_answer: string;
      correct_answer: string;
      explanation: string | null;
    }[] = [];

    for (const q of rows) {
      const selected = String(answers[String(q.id)] ?? '').trim();
      const correct = String(q.correct_answer ?? '').trim();
      const isCorrect = selected !== '' && selected === correct;

      if (isCorrect) {
        correctCount += 1;
      } else {
        wrongQuestions.push({
          question_id: q.id,
          question_num: q.question_num,
          question_text: q.question_text,
          selected_answer: selected || '미응답',
          correct_answer: correct,
          explanation: q.explanation,
        });
      }
    }

    const totalQuestions = rows.length;
    const score = Math.round((correctCount / totalQuestions) * 100);

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO exam_results (user_id, exam_type, round_num, score, total_questions, wrong_questions)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        examType,
        roundNum,
        score,
        totalQuestions,
        JSON.stringify(wrongQuestions),
      ]
    );

    return NextResponse.json(
      {
        resultId: result.insertId,
        exam_type: examType,
        round_num: roundNum,
        score,
        total_questions: totalQuestions,
        correct_count: correctCount,
        passed: score >= 80,
        wrong_questions: wrongQuestions,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/exam/submit error:', error);
    return NextResponse.json(
      { error: '모의고사 채점 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
