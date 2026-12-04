'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';

interface AdminQuestion {
  id: number;
  exam_type: 'BASIC' | 'ASSO';
  round_num: number;
  question_num: number;
  question_text: string;
  correct_answer: string;
}

const SAMPLE_JSON = JSON.stringify(
  [
    {
      exam_type: 'BASIC',
      round_num: 1,
      question_num: 1,
      question_text: '지도학습(Supervised Learning)에 해당하는 알고리즘은?',
      code_snippet: null,
      options: ['K-Means 군집화', '의사결정나무(Decision Tree)', 'PCA 주성분 분석', 'DBSCAN'],
      correct_answer: '2',
      explanation: '의사결정나무는 정답 레이블이 있는 지도학습 분류/회귀 알고리즘입니다.',
    },
  ],
  null,
  2
);

export default function ExamAdminPage() {
  const [filterType, setFilterType] = useState<'BASIC' | 'ASSO'>('BASIC');
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Single question form
  const [examType, setExamType] = useState<'BASIC' | 'ASSO'>('BASIC');
  const [roundNum, setRoundNum] = useState(1);
  const [questionNum, setQuestionNum] = useState(1);
  const [questionText, setQuestionText] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('1');
  const [explanation, setExplanation] = useState('');

  // Bulk JSON
  const [bulkJson, setBulkJson] = useState('');

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/exam/questions?type=${filterType}&round=all`);
      const data = await res.json();
      if (res.ok) {
        setQuestions(data.questions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const handleSingleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const options = [opt1, opt2, opt3, opt4].map((o) => o.trim()).filter(Boolean);
    try {
      const res = await fetch('/api/exam/admin/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_type: examType,
          round_num: roundNum,
          question_num: questionNum,
          question_text: questionText,
          code_snippet: codeSnippet || null,
          options,
          correct_answer: correctAnswer,
          explanation: explanation || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '문항 등록에 실패했습니다.');
        return;
      }
      setFeedback(data.message);
      setQuestionText('');
      setCodeSnippet('');
      setOpt1('');
      setOpt2('');
      setOpt3('');
      setOpt4('');
      setExplanation('');
      fetchQuestions();
    } catch {
      setError('문항 등록 중 오류가 발생했습니다.');
    }
  };

  const handleBulkSubmit = async () => {
    setError('');
    setFeedback('');
    try {
      const parsed = JSON.parse(bulkJson);
      const res = await fetch('/api/exam/admin/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '일괄 등록에 실패했습니다.');
        return;
      }
      setFeedback(data.message);
      setBulkJson('');
      fetchQuestions();
    } catch {
      setError('올바른 JSON 형식이 아닙니다.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('이 문항을 삭제하시겠습니까?')) return;
    const res = await fetch(`/api/exam/admin/questions?id=${id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    }
  };

  const handleCopyTemplate = async () => {
    await navigator.clipboard.writeText(SAMPLE_JSON);
    setFeedback('샘플 JSON 템플릿이 클립보드에 복사되었습니다.');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">모의고사 문항 관리</h1>
          <p className="mt-1 text-sm text-slate-600">
            단일 문항 출제 또는 JSON 일괄 등록을 통해 모의고사 문항을 관리합니다.
          </p>
        </div>
        <Link
          href="/exam"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          모의고사 로비
        </Link>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {feedback}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Single Question Form */}
        <form
          onSubmit={handleSingleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">단일 문항 등록</h2>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">유형</label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as 'BASIC' | 'ASSO')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="BASIC">BASIC</option>
                <option value="ASSO">ASSO</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">회차</label>
              <input
                type="number"
                min={1}
                value={roundNum}
                onChange={(e) => setRoundNum(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">문항 번호</label>
              <input
                type="number"
                min={1}
                value={questionNum}
                onChange={(e) => setQuestionNum(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">문제 지문</label>
            <textarea
              required
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              코드 스니펫 (선택)
            </label>
            <textarea
              rows={2}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="보기 1"
              value={opt1}
              onChange={(e) => setOpt1(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="보기 2"
              value={opt2}
              onChange={(e) => setOpt2(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="보기 3"
              value={opt3}
              onChange={(e) => setOpt3(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="보기 4"
              value={opt4}
              onChange={(e) => setOpt4(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">정답 번호</label>
              <select
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="1">1번</option>
                <option value="2">2번</option>
                <option value="3">3번</option>
                <option value="4">4번</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700">해설 (선택)</label>
              <input
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            문항 등록하기
          </button>
        </form>

        {/* Bulk JSON Upload */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">JSON 일괄 등록</h2>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                샘플 JSON 템플릿 복사
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              JSON 배열 형식으로 여러 문항을 한 번에 등록할 수 있습니다.
            </p>
            <textarea
              rows={14}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              placeholder={SAMPLE_JSON}
              className="mt-4 w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="button"
            onClick={handleBulkSubmit}
            className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            JSON 일괄 등록 실행
          </button>
        </div>
      </div>

      {/* Existing Questions List */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">등록된 문항 목록</h2>
          <div className="flex gap-2">
            {(['BASIC', 'ASSO'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  filterType === t
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">회차/번호</th>
                <th className="px-5 py-3">문제</th>
                <th className="px-5 py-3">정답</th>
                <th className="px-5 py-3 text-right">삭제</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    불러오는 중...
                  </td>
                </tr>
              ) : questions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    등록된 문항이 없습니다.
                  </td>
                </tr>
              ) : (
                questions.map((q) => (
                  <tr key={q.id}>
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-700">
                      {q.round_num}회차 #{q.question_num}
                    </td>
                    <td className="px-5 py-3 text-slate-800">{q.question_text}</td>
                    <td className="whitespace-nowrap px-5 py-3 font-semibold text-indigo-600">
                      {q.correct_answer}번
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(q.id)}
                        className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
