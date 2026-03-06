'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { cn } from '@/lib/utils';
import { CHANNEL_INFO, type ChannelType } from '@/lib/types';

interface DashboardData {
  totalTopics: number;
  published: number;
  pending: number;
  successRate: number;
  recentActivity: {
    id: string;
    title: string;
    channel: string;
    status: string;
    timestamp: string;
  }[];
}

const PIPELINE_STEPS = [
  { step: 1, name: '스크립트 생성', icon: 'description', detail: 'Gemini AI' },
  { step: 2, name: '이미지 생성', icon: 'image', detail: 'Gemini Imagen' },
  { step: 3, name: 'TTS 변환', icon: 'record_voice_over', detail: 'Google TTS' },
  { step: 4, name: '영상 렌더링', icon: 'movie', detail: 'Remotion' },
  { step: 5, name: '채널 등록', icon: 'cloud_upload', detail: 'API Upload' },
];

const VIDEO_CHANNELS: ChannelType[] = ['youtube_shorts', 'instagram_reels', 'tiktok', 'naver_clip'];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch(() => {
        setData({
          totalTopics: 0,
          published: 0,
          pending: 0,
          successRate: 0,
          recentActivity: [],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = [
    {
      label: '전체 주제',
      value: data?.totalTopics ?? 0,
      icon: 'topic',
      trend: null,
    },
    {
      label: '발행 완료',
      value: data?.published ?? 0,
      icon: 'check_circle',
      trend: '+12%',
    },
    {
      label: '대기 중',
      value: data?.pending ?? 0,
      icon: 'pending',
      trend: null,
    },
    {
      label: '성공률',
      value: `${data?.successRate ?? 0}%`,
      icon: 'trending_up',
      trend: null,
    },
  ];

  return (
    <>
      <Header title="대시보드" />
      <div className="p-8 space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="p-6 bg-[#f6f6f8] dark:bg-[#101422] border border-slate-200 dark:border-slate-800 rounded-xl"
            >
              <div className="flex items-center justify-between">
                <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
                  {stat.label}
                </p>
                <span className="material-symbols-outlined text-[#123ede]">
                  {stat.icon}
                </span>
              </div>
              <p className="text-2xl font-bold mt-2">
                {loading ? '-' : stat.value}
              </p>
              {stat.trend && (
                <p className="text-emerald-500 text-[10px] font-bold mt-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px]">
                    trending_up
                  </span>
                  {stat.trend} 이번 주
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Content Pipeline Workflow */}
        <section className="bg-[#f6f6f8] dark:bg-[#101422] border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-[#123ede]">
                account_tree
              </span>
              콘텐츠 파이프라인 워크플로우
            </h3>
            <span className="text-xs text-slate-500">5단계 자동 처리</span>
          </div>
          <div className="p-8">
            <div className="flex flex-wrap items-center justify-between relative">
              <div className="absolute top-6 left-0 w-full h-0.5 bg-slate-200 dark:bg-slate-800 hidden md:block" />
              {PIPELINE_STEPS.map((step, idx) => (
                <div
                  key={step.step}
                  className="relative z-10 flex flex-col items-center gap-3"
                >
                  <div
                    className={cn(
                      'size-12 rounded-full flex items-center justify-center shadow-lg',
                      idx === 0
                        ? 'bg-[#123ede] text-white shadow-[#123ede]/20'
                        : idx === 1
                          ? 'bg-[#f6f6f8] dark:bg-[#101422] border-2 border-[#123ede] text-[#123ede]'
                          : 'bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-400'
                    )}
                  >
                    <span className="material-symbols-outlined">
                      {step.icon}
                    </span>
                  </div>
                  <div className="text-center">
                    <p
                      className={cn(
                        'text-[10px] font-bold uppercase',
                        idx < 2 ? 'text-[#123ede]' : 'text-slate-400'
                      )}
                    >
                      Step {step.step}
                    </p>
                    <p className="text-xs font-semibold">{step.name}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Platform Upload Status */}
          <section className="bg-[#f6f6f8] dark:bg-[#101422] border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-[#123ede]">
                  publish
                </span>
                플랫폼 업로드 상태
              </h3>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              {VIDEO_CHANNELS.map((ch) => {
                const info = CHANNEL_INFO[ch];
                const colorMap: Record<string, string> = {
                  red: 'bg-red-500/10 text-red-500',
                  pink: 'bg-pink-500/10 text-pink-500',
                  cyan: 'bg-indigo-500/10 text-indigo-500',
                  green: 'bg-emerald-500/10 text-emerald-500',
                };
                return (
                  <div
                    key={ch}
                    className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 flex items-center gap-4"
                  >
                    <div
                      className={cn(
                        'size-10 rounded flex items-center justify-center',
                        colorMap[info.color] || 'bg-slate-500/10 text-slate-500'
                      )}
                    >
                      <span className="material-symbols-outlined">
                        {info.icon}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold">{info.name}</p>
                      <p className="text-[10px] text-slate-500">API</p>
                    </div>
                    <span className="size-2 rounded-full bg-emerald-500" />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Activity */}
          <section className="bg-[#f6f6f8] dark:bg-[#101422] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-[#123ede]">
                  history
                </span>
                최근 활동
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {data?.recentActivity?.length ?? 0}건
              </span>
            </div>
            <div className="flex-1 overflow-y-auto max-h-[280px] scrollbar-hide">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/50 sticky top-0 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-4 font-bold uppercase text-[10px] text-slate-500">
                      제목
                    </th>
                    <th className="p-4 font-bold uppercase text-[10px] text-slate-500">
                      채널
                    </th>
                    <th className="p-4 font-bold uppercase text-[10px] text-slate-500">
                      상태
                    </th>
                    <th className="p-4 font-bold uppercase text-[10px] text-slate-500">
                      시간
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(!data?.recentActivity || data.recentActivity.length === 0) && (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-8 text-center text-slate-500"
                      >
                        최근 활동이 없습니다
                      </td>
                    </tr>
                  )}
                  {data?.recentActivity?.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900/30"
                    >
                      <td className="p-4 font-medium">{item.title}</td>
                      <td className="p-4 text-slate-500">{item.channel}</td>
                      <td className="p-4">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold',
                            item.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : item.status === 'failed'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                          )}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">{item.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
