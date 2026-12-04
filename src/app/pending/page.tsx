import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';

export default async function PendingPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-lg items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <svg
            className="h-7 w-7"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          관리자 승인 대기 중입니다
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {user ? (
            <>
              <span className="font-semibold text-slate-800">{user.name}</span>님의 계정은 현재{' '}
              <span className="font-semibold text-amber-700">승인 대기(PENDING)</span> 상태입니다.
            </>
          ) : (
            '현재 계정은 관리자 승인 대기 상태입니다.'
          )}
          <br />
          관리자가 등급(BASIC / ASSOCIATE)을 승인한 후 공지/자료실과 모의고사를 이용하실 수
          있습니다.
        </p>

        <div className="mt-7 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            메인으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
