import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {/* Hero Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <div className="max-w-3xl">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            AI 활용능력 자격증 스터디 포털
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            AICE Basic &amp; Associate 합격으로 가는 가장 체계적인 학습 공간
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            핵심 개념 정리, 기출·모의고사 실습, 그리고 스터디원 간의 자료 공유까지 한곳에서
            준비하세요.
          </p>

          {/* Quick Action Buttons by Auth State */}
          <div className="mt-8 flex flex-wrap gap-3">
            {!user && (
              <>
                <Link
                  href="/login"
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  로그인하고 시작하기
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  스터디 회원가입
                </Link>
              </>
            )}

            {user && user.role === 'PENDING' && (
              <Link
                href="/pending"
                className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
              >
                승인 대기 상태 확인하기
              </Link>
            )}

            {user && user.role !== 'PENDING' && (
              <>
                <Link
                  href="/board"
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  공지/자료실 바로가기
                </Link>
                <Link
                  href="/exam"
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  모의고사 풀기
                </Link>
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    회원 권한 관리
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Exam Info Cards */}
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
              AICE Basic
            </span>
            <span className="text-xs font-medium text-slate-500">비전공자 · 입문자 추천</span>
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            노코드(No-Code) 기반 AI 모델링 실무
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            코딩 없이 직관적인 GUI 환경(AIDU ez)을 활용하여 데이터 전처리, 시각화,
            머신러닝 모델 학습 및 평가 역량을 검증합니다.
          </p>
          <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
            <li>• 시험 시간: 90분 / 100% 실기형</li>
            <li>• 주요 영역: 데이터 이해, 전처리, 모델링, 성능 평가</li>
            <li>• 합격 기준: 100점 만점 중 70점 이상</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              AICE Associate
            </span>
            <span className="text-xs font-medium text-slate-500">전공자 · 실무자 추천</span>
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Python 기반 데이터 분석 및 딥러닝 구현
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Python(Pandas, Scikit-learn, TensorFlow/Keras) 코드를 직접 작성하여
            데이터 전처리부터 머신러닝·딥러닝 모델링까지 수행합니다.
          </p>
          <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
            <li>• 시험 시간: 90분 / Python 코딩 실기</li>
            <li>• 주요 영역: EDA, 결측치/이상치 처리, ML/DL 모델링</li>
            <li>• 합격 기준: 100점 만점 중 70점 이상</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
