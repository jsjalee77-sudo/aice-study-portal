'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

interface ExamQuestion {
  id: number;
  question_num: number;
  question_text: string;
  code_snippet: string | null;
  options: string[];
}

const EXAM_DURATION_SECONDS = 90 * 60; // 90 minutes

function ExamTakeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const examType = searchParams.get('type') === 'ASSO' ? 'ASSO' : 'BASIC';
  const roundNum = Number(searchParams.get('round')) || 1;

  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(EXAM_DURATION_SECONDS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    const loadQuestions = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(
          `/api/exam/questions?type=${examType}&round=${roundNum}`
        );
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || '문항을 불러올 수 없습니다.');
          return;
        }
        setQuestions(data.questions ?? []);
      } catch {
        setError('서버와 통신하는 중 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    };
    loadQuestions();
  }, [examType, roundNum]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (submittedRef.current) return;
      if (!isAuto && !confirm('답안을 제출하시겠습니까?')) return;

      submittedRef.current = true;
      setSubmitting(true);

      try {
        const res = await fetch('/api/exam/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exam_type: examType,
            round_num: roundNum,
            answers,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          submittedRef.current = false;
          alert(data.error || '답안 제출에 실패했습니다.');
          return;
        }

        router.push(`/exam/result/${data.resultId}`);
      } catch {
        submittedRef.current = false;
        alert('답안 제출 중 오류가 발생했습니다.');
      } finally {
        setSubmitting(false);
      }
    },
    [answers, examType, roundNum, router]
  );

  useEffect(() => {
    if (loading || error || questions.length === 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, error, questions.length, handleSubmit]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-500">
        모의고사 문항을 불러오는 중입니다...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-base font-semibold text-rose-800">{error}</p>
          <Link
            href="/exam"
            className="mt-4 inline-block rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            모의고사 로비로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-base font-semibold text-slate-800">
            등록된 {examType} 모의고사 문항이 없습니다.
          </p>
          <Link
            href="/exam"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            모의고사 로비로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      {/* Sticky Top Exam Bar */}
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
              AICE {examType} {roundNum}회차
            </span>
            <span className="text-sm text-slate-600">
              응답 {answeredCount} / {questions.length}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div
              className={`rounded-lg px-3 py-1.5 font-mono text-sm font-bold ${
                timeLeft <= 300
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              남은 시간 {formatTime(timeLeft)}
            </div>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? '채점 중...' : '답안 제출하기'}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-3">
        {/* Question Panel */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-indigo-600">
                문제 {currentQuestion.question_num}
              </span>
              <span className="text-xs text-slate-400">
                {currentIndex + 1} / {questions.length}
              </span>
            </div>

            <h2 className="mt-3 whitespace-pre-wrap text-lg font-semibold leading-relaxed text-slate-900">
              {currentQuestion.question_text}
            </h2>

            {currentQuestion.code_snippet && (
              <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                <code>{currentQuestion.code_snippet}</code>
              </pre>
            )}

            <div className="mt-6 space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const optionValue = String(idx + 1);
                const selected = answers[currentQuestion.id] === optionValue;

                return (
                  <button
                    key={optionValue}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: optionValue,
                      }))
                    }
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        selected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {optionValue}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex justify-between border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                ← 이전 문제
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(questions.length - 1, prev + 1)
                  )
                }
                disabled={currentIndex === questions.length - 1}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
              >
                다음 문제 →
              </button>
            </div>
          </div>
        </div>

        {/* OMR Navigator Panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-36 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">OMR 답안 표기 현황</h3>
            <p className="mt-1 text-xs text-slate-500">
              번호를 클릭하면 해당 문항으로 이동합니다.
            </p>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.id]);
                const isCurrent = idx === currentIndex;

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      isCurrent
                        ? 'ring-2 ring-indigo-600 ring-offset-1 ' +
                          (isAnswered
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-900')
                        : isAnswered
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {q.question_num}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ExamTakePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">로딩 중...</div>}>
      <ExamTakeContent />
    </Suspense>
  );
}
