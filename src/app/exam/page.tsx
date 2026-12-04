'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { UserRole } from '@/lib/auth';

interface ExamResultItem {
  id: number;
  exam_type: 'BASIC' | 'ASSO';
  round_num: number;
  score: number;
  total_questions: number;
  taken_at: string;
}

export default function ExamLobbyPage() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [myResults, setMyResults] = useState<ExamResultItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/exam/results');
        if (res.ok) {
          const data = await res.json();
          setMyResults(data.myResults ?? []);
        }
        // Also check if ASSO is accessible by probing or decoding; simpler: check admin/questions or infer
        const assoCheck = await fetch('/api/exam/questions?type=ASSO&round=1');
        if (assoCheck.status === 403) {
          setRole('BASIC');
        } else {
          // Check if ADMIN by probing admin endpoint
          const adminCheck = await fetch('/api/admin/users');
          setRole(adminCheck.ok ? 'ADMIN' : 'ASSO');
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const canTakeAsso = role === 'ASSO' || role === 'ADMIN';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">온라인 모의고사</h1>
          <p className="mt-1 text-sm text-slate-600">
            실전과 동일한 제한 시간(90분)과 OMR 답안 표기 환경에서 모의고사를 응시하세요.
          </p>
        </div>

        {role === 'ADMIN' && (
          <Link
            href="/exam/admin"
            className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            문제 관리 및 일괄 등록
          </Link>
        )}
      </div>

      {/* Exam Selection Cards */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                AICE Basic
              </span>
              <span className="text-xs font-medium text-slate-500">제한 시간 90분 · 합격 80점</span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              AICE Basic 실전 모의고사
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              노코드 AI 모델링, 데이터 전처리 및 성능 평가 핵심 개념을 점검합니다.
            </p>
          </div>
          <div className="mt-6">
            <Link
              href="/exam/take?type=BASIC&round=1"
              className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Basic 모의고사 응시하기
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                AICE Associate
              </span>
              <span className="text-xs font-medium text-slate-500">제한 시간 90분 · 합격 80점</span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              AICE Associate 실전 모의고사
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Python 기반 데이터 분석, 머신러닝·딥러닝 코드 구현 역량을 검증합니다.
            </p>
          </div>
          <div className="mt-6">
            {loading ? (
              <div className="rounded-xl bg-slate-100 py-3 text-center text-sm text-slate-500">
                권한 확인 중...
              </div>
            ) : canTakeAsso ? (
              <Link
                href="/exam/take?type=ASSO&round=1"
                className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Associate 모의고사 응시하기
              </Link>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-medium text-amber-800">
                ASSO 이상 등급으로 업그레이드 후 응시할 수 있습니다.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* My Recent Results */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">내 최근 응시 성적 이력</h2>
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">시험 유형</th>
                  <th className="px-5 py-3.5">회차</th>
                  <th className="px-5 py-3.5">점수</th>
                  <th className="px-5 py-3.5">합격 여부</th>
                  <th className="px-5 py-3.5">응시일</th>
                  <th className="px-5 py-3.5 text-right">리포트</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      이력을 불러오는 중입니다...
                    </td>
                  </tr>
                ) : myResults.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      아직 응시한 모의고사가 없습니다.
                    </td>
                  </tr>
                ) : (
                  myResults.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                        {item.exam_type}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {item.round_num}회차
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-900">
                        {item.score}점
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.score >= 80
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {item.score >= 80 ? '합격' : '불합격'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {new Date(item.taken_at).toLocaleString('ko-KR')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <Link
                          href={`/exam/result/${item.id}`}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          상세 보기 →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
