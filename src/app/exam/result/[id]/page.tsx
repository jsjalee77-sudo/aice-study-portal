'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

interface WrongQuestion {
  question_id: number;
  question_num: number;
  question_text: string;
  selected_answer: string;
  correct_answer: string;
  explanation: string | null;
}

interface ExamResultDetail {
  id: number;
  exam_type: 'BASIC' | 'ASSO';
  round_num: number;
  score: number;
  total_questions: number;
  wrong_questions: WrongQuestion[];
  taken_at: string;
  user_name: string;
}

export default function ExamResultPage() {
  const params = useParams<{ id: string }>();
  const [result, setResult] = useState<ExamResultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/exam/results?id=${params.id}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || '결과를 불러올 수 없습니다.');
          return;
        }
        setResult(data.result);
      } catch {
        setError('서버와 통신하는 중 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-slate-500">
        채점 결과를 불러오는 중입니다...
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-base font-semibold text-rose-800">
            {error || '응시 결과를 찾을 수 없습니다.'}
          </p>
          <Link
            href="/exam"
            className="mt-4 inline-block rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm"
          >
            모의고사 로비로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const passed = result.score >= 80;
  const wrongCount = result.wrong_questions.length;
  const correctCount = result.total_questions - wrongCount;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/exam"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          ← 모의고사 로비로 돌아가기
        </Link>
      </div>

      {/* Summary Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              AICE {result.exam_type} {result.round_num}회차
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              모의고사 채점 결과 리포트
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              응시자: {result.user_name} ·{' '}
              {new Date(result.taken_at).toLocaleString('ko-KR')}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-medium text-slate-500">총점 (합격 기준 80점)</p>
              <p className="text-4xl font-extrabold text-slate-900">
                {result.score}
                <span className="text-lg font-semibold text-slate-500">점</span>
              </p>
            </div>
            <span
              className={`rounded-2xl px-4 py-2 text-sm font-bold ${
                passed
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {passed ? '합격' : '불합격'}
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-slate-100 pt-6 text-center">
          <div>
            <p className="text-xs text-slate-500">전체 문항</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {result.total_questions}문항
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">정답</p>
            <p className="mt-1 text-lg font-bold text-emerald-600">
              {correctCount}문항
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">오답</p>
            <p className="mt-1 text-lg font-bold text-rose-600">
              {wrongCount}문항
            </p>
          </div>
        </div>
      </section>

      {/* Wrong Questions Review */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">
          오답 노트 및 상세 해설 ({wrongCount}문항)
        </h2>

        {wrongCount === 0 ? (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center text-emerald-800">
            모든 문항을 맞히셨습니다! 완벽합니다.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {result.wrong_questions.map((wq) => (
              <div
                key={wq.question_id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-rose-600">
                    문제 {wq.question_num}번
                  </span>
                  <div className="flex gap-3 text-xs font-semibold">
                    <span className="rounded bg-rose-50 px-2 py-1 text-rose-700">
                      내 답안: {wq.selected_answer}
                    </span>
                    <span className="rounded bg-emerald-50 px-2 py-1 text-emerald-700">
                      정답: {wq.correct_answer}
                    </span>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm font-medium text-slate-900">
                  {wq.question_text}
                </p>

                {wq.explanation && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                    <strong className="block text-slate-900">해설</strong>
                    <p className="mt-1 whitespace-pre-wrap">{wq.explanation}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
