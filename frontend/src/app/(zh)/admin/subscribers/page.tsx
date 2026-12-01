'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle, Mail, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatArticleDateTime } from '@/lib/formatters';

type Subscriber = {
  id: number;
  email: string;
  subscribed_at: string;
  is_active: number;
};

type StatusFilter = 'all' | 'active' | 'inactive';

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:8787';
const LIST_LIMIT = 500;

export default function AdminSubscribersPage() {
  const { token } = useAuth();
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const requestRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${backendUrl}/api/subscribe/list`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || '订阅记录加载失败，请重试。');
      }
      if (!Array.isArray(data?.subscribers)) {
        throw new Error('订阅记录返回异常，请重试。');
      }
      setSubscribers(data.subscribers);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : '订阅记录加载失败，请重试。');
      }
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
    return () => requestRef.current?.abort();
  }, [load]);

  const activeCount = subscribers.filter((item) => item.is_active === 1).length;
  const inactiveCount = subscribers.length - activeCount;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return subscribers.filter((item) =>
      item.email.toLowerCase().includes(query)
      && (status === 'all' || (status === 'active' ? item.is_active === 1 : item.is_active !== 1))
    );
  }, [search, status, subscribers]);

  return (
    <section aria-labelledby="subscribers-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="subscribers-heading" className="flex items-center gap-2 text-2xl font-bold text-slate-950">
          <Mail className="size-5 text-brand" />邮件订阅
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          disabled={isLoading}
          className="inline-flex min-h-10 items-center gap-2 rounded-control border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${isLoading ? 'animate-spin' : ''}`} />刷新
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-control border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex min-h-11 items-center gap-2 rounded-control border border-slate-200 bg-white px-3 focus-within:border-sky-300 focus-within:ring-2 focus-within:ring-sky-100 sm:w-80">
          <Search className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="sr-only">搜索邮箱</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索邮箱"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-800 outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          订阅状态
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            className="min-h-11 rounded-control border border-slate-200 bg-white px-3 text-slate-800"
          >
            <option value="all">全部</option>
            <option value="active">订阅中</option>
            <option value="inactive">已退订</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500" aria-live="polite">
        {!isLoading && !error && (
          <>
            <span>已加载 {subscribers.length} 条</span>
            <span>订阅中 {activeCount}</span>
            <span>已退订 {inactiveCount}</span>
            <span>符合筛选 {filtered.length} 条</span>
          </>
        )}
      </div>
      {subscribers.length >= LIST_LIMIT && (
        <p className="mt-3 text-sm text-amber-700">当前显示最近 500 条记录，搜索和统计仅涵盖这些记录。</p>
      )}

      <div className="surface-card mt-4 overflow-hidden">
        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500" role="status">
            <LoaderCircle className="size-4 animate-spin" />正在加载订阅记录…
          </div>
        ) : error ? (
          <div className="py-12 text-center">
            <button type="button" onClick={() => void load()} className="min-h-10 px-3 text-sm font-medium text-brand hover:underline">重试加载</button>
          </div>
        ) : subscribers.length === 0 ? (
          <p className="py-14 text-center text-sm text-slate-500">还没有邮箱订阅记录。</p>
        ) : filtered.length === 0 ? (
          <p className="py-14 text-center text-sm text-slate-500">没有符合筛选条件的订阅记录。</p>
        ) : (
          <div className="max-h-[65vh] overflow-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">邮箱订阅记录</caption>
              <thead className="sticky top-0 bg-slate-50 text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">邮箱</th>
                  <th scope="col" className="px-4 py-3 font-medium">订阅时间</th>
                  <th scope="col" className="px-4 py-3 font-medium">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="min-w-44 break-all px-4 py-4 font-medium text-slate-900">{item.email}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                      <time dateTime={item.subscribed_at}>{formatArticleDateTime(item.subscribed_at)}</time>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 ${item.is_active === 1 ? 'text-emerald-700' : 'text-slate-500'}`}>
                        <span className={`size-1.5 rounded-full ${item.is_active === 1 ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
                        {item.is_active === 1 ? '订阅中' : '已退订'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
