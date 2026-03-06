'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { cn } from '@/lib/utils';
import { CHANNEL_INFO, type ChannelType, type Content } from '@/lib/types';

export default function ResultsPage() {
  const [results, setResults] = useState<Content[]>([]);
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    fetch('/api/results')
      .then((r) => r.json())
      .then((d) => setResults(d.results || []))
      .catch(() => {});
  }, []);

  const filtered = results.filter((r) => {
    if (filterPlatform !== 'all' && r.channel !== filterPlatform) return false;
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const statusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'failed':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400';
      default:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
    }
  };

  const statusLabel: Record<string, string> = {
    published: '발행됨',
    failed: '실패',
    pending: '대기 중',
    generating: '생성 중',
    ready: '준비됨',
    publishing: '발행 중',
  };

  return (
    <>
      <Header title="결과" />
      <div className="p-8 space-y-6">
        <div>
          <h2 className="text-2xl font-black tracking-tight">발행 결과</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            각 채널별 콘텐츠 발행 결과를 확인합니다.
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
              플랫폼
            </label>
            <select
              value={filterPlatform}
              onChange={(e) => {
                setFilterPlatform(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-[#123ede] focus:border-[#123ede]"
            >
              <option value="all">전체</option>
              {(Object.entries(CHANNEL_INFO) as [ChannelType, (typeof CHANNEL_INFO)[ChannelType]][]).map(
                ([ch, info]) => (
                  <option key={ch} value={ch}>
                    {info.name}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
              상태
            </label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-[#123ede] focus:border-[#123ede]"
            >
              <option value="all">전체</option>
              <option value="published">발행됨</option>
              <option value="failed">실패</option>
              <option value="pending">대기 중</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    시간
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    플랫폼
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    제목
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    상태
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    링크
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {paginated.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      발행된 콘텐츠가 없습니다
                    </td>
                  </tr>
                )}
                {paginated.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {item.updated_at}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-slate-400">
                          {CHANNEL_INFO[item.channel]?.icon || 'link'}
                        </span>
                        <span className="text-sm font-medium">
                          {CHANNEL_INFO[item.channel]?.name || item.channel}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      {item.title}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          statusBadge(item.status)
                        )}
                      >
                        {statusLabel[item.status] || item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {item.published_url ? (
                        <a
                          href={item.published_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#123ede] hover:underline text-sm flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-sm">
                            open_in_new
                          </span>
                          보기
                        </a>
                      ) : (
                        <span className="text-slate-400 text-sm">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              {filtered.length}건 중 {(page - 1) * perPage + 1}-
              {Math.min(page * perPage, filtered.length)}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-xs font-bold rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                이전
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={cn(
                    'px-3 py-1 text-xs font-bold rounded',
                    p === page
                      ? 'bg-[#123ede] text-white'
                      : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 text-xs font-bold rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                다음
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
