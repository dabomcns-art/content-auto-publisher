'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { cn } from '@/lib/utils';
import type { Schedule, Topic } from '@/lib/types';

export default function SchedulePage() {
  const [enabled, setEnabled] = useState(false);
  const [interval, setInterval_] = useState('daily');
  const [dailyTime, setDailyTime] = useState('09:00');
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/schedules')
      .then((r) => r.json())
      .then((d) => {
        setSchedules(d.schedules || []);
        setLogs(d.logs || []);
      })
      .catch(() => {});

    fetch('/api/topics')
      .then((r) => r.json())
      .then((d) =>
        setTopics(
          (d.topics || []).filter((t: Topic) => t.status === 'pending' || t.status === 'ready')
        )
      )
      .catch(() => {});
  }, []);

  const handleSaveSchedule = async () => {
    try {
      await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          interval: interval,
          dailyTime,
        }),
      });
    } catch {
      // error handling
    }
  };

  return (
    <>
      <Header title="스케줄" />
      <div className="p-8 space-y-6">
        <div>
          <h2 className="text-2xl font-black tracking-tight">스케줄 관리</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            콘텐츠 자동 발행 스케줄을 설정하고 관리합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Scheduler Config */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h3 className="font-bold flex items-center gap-2 mb-6">
              <span className="material-symbols-outlined text-[#123ede]">
                schedule
              </span>
              스케줄러 설정
            </h3>
            <div className="space-y-5">
              {/* Master Toggle */}
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-bold">자동 실행</p>
                  <p className="text-[10px] text-slate-500">
                    스케줄에 따라 자동으로 파이프라인을 실행합니다
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#123ede]" />
                </label>
              </div>

              {/* Interval */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                  실행 주기
                </label>
                <select
                  value={interval}
                  onChange={(e) => setInterval_(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                >
                  <option value="hourly">매 시간</option>
                  <option value="daily">매일</option>
                  <option value="weekly">매주</option>
                  <option value="custom">사용자 지정</option>
                </select>
              </div>

              {/* Daily Time */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                  실행 시간
                </label>
                <input
                  type="time"
                  value={dailyTime}
                  onChange={(e) => setDailyTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                />
              </div>

              <button
                onClick={handleSaveSchedule}
                className="w-full py-2.5 bg-[#123ede] hover:bg-[#123ede]/90 text-white rounded-lg text-sm font-bold transition-all"
              >
                스케줄 저장
              </button>
            </div>
          </section>

          {/* Topic Queue */}
          <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-[#123ede]">
                  queue
                </span>
                대기 중인 주제
              </h3>
              <span className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500">
                {topics.length}건
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      제목
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      상태
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      생성일
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {topics.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-6 py-8 text-center text-slate-500"
                      >
                        대기 중인 주제가 없습니다
                      </td>
                    </tr>
                  )}
                  {topics.map((topic) => (
                    <tr
                      key={topic.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm font-medium">
                        {topic.title}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                          {topic.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {topic.created_at}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Execution History */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-[#123ede]">
                history
              </span>
              실행 기록
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    시간
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    주기
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    상태
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    메시지
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {schedules.length === 0 && logs.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-8 text-center text-slate-500"
                    >
                      실행 기록이 없습니다
                    </td>
                  </tr>
                )}
                {schedules.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {s.last_run || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm font-mono">
                      {s.cron_expression}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          s.is_active
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400'
                        )}
                      >
                        {s.is_active ? '활성' : '비활성'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      다음 실행: {s.next_run || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
