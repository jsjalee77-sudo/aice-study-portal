'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { CATEGORY_LABELS, type BoardCategory } from '@/lib/board';

interface PostDetail {
  id: number;
  user_id: number;
  category: BoardCategory;
  title: string;
  content: string;
  file_url: string | null;
  file_name: string | null;
  views: number;
  created_at: string;
  author_name: string;
  author_role: string;
}

interface CommentItem {
  id: number;
  post_id: number;
  user_id: number;
  content: string;
  created_at: string;
  author_name: string;
  author_role: string;
}

export default function BoardDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const postId = params.id;

  const [post, setPost] = useState<PostDetail | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [postRes, commentsRes] = await Promise.all([
        fetch(`/api/posts/${postId}`),
        fetch(`/api/posts/${postId}/comments`),
      ]);

      const postData = await postRes.json();
      if (!postRes.ok) {
        setError(postData.error || '게시글을 불러올 수 없습니다.');
        return;
      }
      setPost(postData.post);

      if (commentsRes.ok) {
        const commentsData = await commentsRes.json();
        setComments(commentsData.comments ?? []);
      }
    } catch {
      setError('서버와 통신하는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '댓글 등록에 실패했습니다.');
        return;
      }

      setComments((prev) => [...prev, data.comment]);
      setCommentInput('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('이 게시글을 삭제하시겠습니까?')) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '삭제 권한이 없거나 삭제에 실패했습니다.');
        return;
      }
      router.push('/board');
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-slate-500">
        게시글을 불러오는 중입니다...
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-base font-semibold text-rose-800">
            {error || '게시글을 찾을 수 없습니다.'}
          </p>
          <Link
            href="/board"
            className="mt-4 inline-block rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            목록으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/board"
          className="text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          ← 목록으로 돌아가기
        </Link>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
        >
          {deleting ? '삭제 중...' : '게시글 삭제'}
        </button>
      </div>

      {/* Post Card */}
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            {CATEGORY_LABELS[post.category]}
          </span>
          <span className="text-xs text-slate-500">
            작성자: <strong className="text-slate-700">{post.author_name}</strong>
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500">
            {new Date(post.created_at).toLocaleString('ko-KR')}
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500">조회 {post.views}</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{post.title}</h1>

        {/* Attached Resource Card */}
        {post.file_url && (
          <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                첨부 학습 자료
              </p>
              <p className="mt-0.5 text-sm font-medium text-slate-900">
                {post.file_name || post.file_url}
              </p>
            </div>
            <a
              href={post.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              자료 열람 / 다운로드 ↗
            </a>
          </div>
        )}

        <div className="mt-6 whitespace-pre-wrap border-t border-slate-100 pt-6 text-sm leading-relaxed text-slate-800">
          {post.content}
        </div>
      </article>

      {/* Comments Section */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold text-slate-900">
          댓글 ({comments.length})
        </h2>

        <div className="mt-4 space-y-4">
          {comments.length === 0 ? (
            <p className="text-sm text-slate-500">아직 등록된 댓글이 없습니다.</p>
          ) : (
            comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    {comment.author_name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(comment.created_at).toLocaleString('ko-KR')}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                  {comment.content}
                </p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleCommentSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="댓글을 입력하세요..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            disabled={submittingComment}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {submittingComment ? '등록 중...' : '댓글 등록'}
          </button>
        </form>
      </section>
    </div>
  );
}
