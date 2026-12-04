'use client';

import { useEffect, useState } from 'react';
import type { UserRole } from '@/lib/auth';

interface AdminUserRow {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  created_at: string;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'PENDING', label: 'PENDING (승인대기)' },
  { value: 'BASIC', label: 'BASIC' },
  { value: 'ASSO', label: 'ASSO (Associate)' },
  { value: 'ADMIN', label: 'ADMIN (관리자)' },
];

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<Record<number, UserRole>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '회원 목록을 불러오지 못했습니다.');
        return;
      }
      const list: AdminUserRow[] = data.users ?? [];
      setUsers(list);
      const initialRoles: Record<number, UserRole> = {};
      for (const u of list) {
        initialRoles[u.id] = u.role;
      }
      setSelectedRoles(initialRoles);
    } catch {
      setError('서버와 통신하는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSaveRole = async (userId: number) => {
    const newRole = selectedRoles[userId];
    if (!newRole) return;

    setSavingId(userId);
    setError('');
    setFeedback('');

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: newRole }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '등급 변경에 실패했습니다.');
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      setFeedback(`회원 #${userId}의 등급이 ${newRole}(으)로 변경되었습니다.`);
    } catch {
      setError('등급 변경 중 오류가 발생했습니다.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">회원 권한 관리</h1>
          <p className="mt-1 text-sm text-slate-600">
            가입된 회원의 등급(PENDING / BASIC / ASSO / ADMIN)을 승인 및 변경합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchUsers}
          disabled={loading}
          className="self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          새로고침
        </button>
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

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">이름</th>
                <th className="px-5 py-3.5">이메일</th>
                <th className="px-5 py-3.5">가입일</th>
                <th className="px-5 py-3.5">등급 변경</th>
                <th className="px-5 py-3.5 text-right">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    회원 목록을 불러오는 중입니다...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    등록된 회원이 없습니다.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const currentSelected = selectedRoles[user.id] ?? user.role;
                  const isChanged = currentSelected !== user.role;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-500">
                        #{user.id}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-900">
                        {user.name}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {user.email}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {new Date(user.created_at).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <select
                          value={currentSelected}
                          onChange={(e) =>
                            setSelectedRoles((prev) => ({
                              ...prev,
                              [user.id]: e.target.value as UserRole,
                            }))
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSaveRole(user.id)}
                          disabled={savingId === user.id || !isChanged}
                          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {savingId === user.id ? '저장 중...' : '저장'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
