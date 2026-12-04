'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  BOARD_CATEGORIES,
  CATEGORY_LABELS,
  type BoardCategory,
} from '@/lib/board';

interface PostListItem {
  id: number;
  user_id: number;
  category: BoardCategory;
  title: string;
  file_url: string | null;
  file_name: string | null;
  views: number;
  created_at: string;
  author_name: string;
  author_role: string;
}

export default function BoardPage() {
  const [activeCategory, setActiveCategory] = useState<BoardCategory | 'ALL'>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbiddenMessage, setForbiddenMessage] = useState('');

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    setForbiddenMessage('');
    try {
      const params = new URLSearchParams();
      if (activeCategory !== 'ALL') {
        params.set('category', activeCategory);
      }
      if (searchQuery) {
        params.set('q', searchQuery);
      }

      const res = await fetch(`/api/posts?${params.toString()}`);
      const data = await res.json();

      if (res.status === 403) {
        setPosts([]);
        setForbiddenMessage(
          data.error || '해당 카테고리를 열람할 권한이 없습니다.'
        );
        return;
      }

      if (!res.ok) {
        setError(data.error || '게시글을 불러오지 못했습니다.');
        return;
      }

      setPosts(data.posts ?? []);
    } catch {
      setError('서버와 통신하는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [activeCategory, searchQuery]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">공지 및 학습 자료실</h1>
          <p className="mt-1 text-sm text-slate-600">
            공지사항, 과정별 실습 자료, 질문과 답변을 확인하세요.
          </p>
        </div>

        <Link
          href={
            activeCategory === 'ALL'
              ? '/board/write'
              : `/board/write?category=${activeCategory}`
          }
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          새 글 작성
        </Link>
      </div>

      {/* Category Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory('ALL')}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            activeCategory === 'ALL'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          전체 보기
        </button>
        {BOARD_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setActiveCategory(cat.key)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeCategory === cat.key
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="mt-4 flex gap-2">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="제목 또는 내용으로 검색..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="submit"
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          검색
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {forbiddenMessage && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <p className="text-base font-semibold text-amber-900">{forbiddenMessage}</p>
          <p className="mt-2 text-sm text-amber-700">
            AICE Associate 자료실은 ASSO 또는 ADMIN 등급 회원만 열람할 수 있습니다.
          </p>
        </div>
      )}

      {/* Posts Table */}
      {!forbiddenMessage && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">카테고리</th>
                  <th className="px-5 py-3.5">제목</th>
                  <th className="px-5 py-3.5">작성자</th>
                  <th className="px-5 py-3.5">작성일</th>
                  <th className="px-5 py-3.5 text-right">조회</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                      게시글을 불러오는 중입니다...
                    </td>
                  </tr>
                ) : posts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                      등록된 게시글이 없습니다.
                    </td>
                  </tr>
                ) : (
                  posts.map((post) => (
                    <tr key={post.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {CATEGORY_LABELS[post.category]}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/board/${post.id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {post.title}
                        </Link>
                        {post.file_url && (
                          <span className="ml-2 inline-flex items-center rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">
                            자료첨부
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {post.author_name}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {new Date(post.created_at).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-slate-500">
                        {post.views}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
