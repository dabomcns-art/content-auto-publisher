'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import { cn } from '@/lib/utils';
import type { PipelineStep } from '@/lib/types';

const INITIAL_STEPS: PipelineStep[] = [
  { step: 1, name: '스크립트 생성', status: 'pending' },
  { step: 2, name: '이미지 생성', status: 'pending' },
  { step: 3, name: 'TTS 변환', status: 'pending' },
  { step: 4, name: '영상 렌더링', status: 'pending' },
  { step: 5, name: '채널 등록', status: 'pending' },
];

const STEP_ICONS = ['description', 'image', 'record_voice_over', 'movie', 'cloud_upload'];

export default function PipelinePage() {
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS);
  const [logs, setLogs] = useState<string[]>([
    '> 파이프라인 대기 중...',
  ]);
  const [running, setRunning] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    setLogs((prev) => [...prev, '> 파이프라인 시작...']);

    try {
      const res = await fetch('/api/pipeline/start', { method: 'POST' });
      if (res.ok) {
        setLogs((prev) => [...prev, '> 파이프라인 요청 성공']);
        // Simulate step progress
        for (let i = 0; i < steps.length; i++) {
          await new Promise((r) => setTimeout(r, 800));
          setSteps((prev) =>
            prev.map((s, idx) =>
              idx === i
                ? { ...s, status: 'running' }
                : idx < i
                  ? { ...s, status: 'done' }
                  : s
            )
          );
          setLogs((prev) => [
            ...prev,
            `> Step ${i + 1}: ${INITIAL_STEPS[i].name} 처리 중...`,
          ]);
        }
        setSteps((prev) => prev.map((s) => ({ ...s, status: 'done' })));
        setLogs((prev) => [...prev, '> 파이프라인 완료!']);
      } else {
        setLogs((prev) => [...prev, '> 오류: 파이프라인 시작 실패']);
      }
    } catch {
      setLogs((prev) => [...prev, '> 오류: 네트워크 오류']);
    } finally {
      setRunning(false);
    }
  };

  const stepStatusStyle = (status: PipelineStep['status']) => {
    switch (status) {
      case 'done':
        return 'bg-emerald-500 text-white';
      case 'running':
        return 'bg-[#123ede] text-white animate-subtle-pulse';
      case 'error':
        return 'bg-rose-500 text-white';
      default:
        return 'bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-400';
    }
  };

  return (
    <>
      <Header title="파이프라인" />
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">
              콘텐츠 파이프라인
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              콘텐츠 생성 파이프라인의 실시간 진행 상황을 모니터링합니다.
            </p>
          </div>
          <button
            onClick={handleRun}
            disabled={running}
            className={cn(
              'flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg',
              running
                ? 'bg-slate-500 cursor-not-allowed text-white'
                : 'bg-[#123ede] hover:bg-[#123ede]/90 text-white shadow-[#123ede]/20'
            )}
          >
            <span className="material-symbols-outlined text-sm">
              {running ? 'hourglass_top' : 'play_arrow'}
            </span>
            {running ? '실행 중...' : '파이프라인 실행'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Workflow Progress */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#123ede]">
                    account_tree
                  </span>
                  워크플로우 진행률
                </h3>
              </div>
              <div className="p-8">
                <div className="flex items-center justify-between relative">
                  <div className="absolute top-6 left-0 w-full h-0.5 bg-slate-200 dark:bg-slate-800" />
                  {steps.map((step, idx) => (
                    <div
                      key={step.step}
                      className="relative z-10 flex flex-col items-center gap-3"
                    >
                      <div
                        className={cn(
                          'size-12 rounded-full flex items-center justify-center shadow-md transition-all duration-300',
                          stepStatusStyle(step.status)
                        )}
                      >
                        <span className="material-symbols-outlined">
                          {step.status === 'done'
                            ? 'check'
                            : step.status === 'error'
                              ? 'error'
                              : STEP_ICONS[idx]}
                        </span>
                      </div>
                      <div className="text-center">
                        <p
                          className={cn(
                            'text-[10px] font-bold uppercase',
                            step.status === 'done'
                              ? 'text-emerald-500'
                              : step.status === 'running'
                                ? 'text-[#123ede]'
                                : 'text-slate-400'
                          )}
                        >
                          Step {step.step}
                        </p>
                        <p className="text-xs font-semibold">{step.name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Preview Area */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#123ede]">
                    preview
                  </span>
                  실시간 출력 미리보기
                </h3>
              </div>
              <div className="p-8 flex items-center justify-center min-h-[200px]">
                <div className="text-center text-slate-500">
                  <span className="material-symbols-outlined text-4xl mb-2 block">
                    smart_display
                  </span>
                  <p className="text-sm">
                    파이프라인을 실행하면 결과가 여기에 표시됩니다
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Right Panel */}
          <div className="space-y-6">
            {/* Pipeline Config */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  tune
                </span>
                파이프라인 설정
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">자동 재시도</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#123ede]" />
                  </label>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">병렬 처리</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#123ede]" />
                  </label>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">중간 저장</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#123ede]" />
                  </label>
                </div>
              </div>
            </section>

            {/* Logs */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#123ede]">
                    terminal
                  </span>
                  시스템 로그
                </h3>
              </div>
              <div className="bg-slate-950 p-4 max-h-[300px] overflow-y-auto scrollbar-hide font-mono text-[11px] text-emerald-400/80 space-y-1">
                {logs.map((log, i) => (
                  <p key={i}>{log}</p>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
