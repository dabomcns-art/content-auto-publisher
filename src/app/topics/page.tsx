'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { cn } from '@/lib/utils';
import {
  CHANNEL_INFO,
  DEFAULT_TTS_CONFIG,
  DEFAULT_REMOTION_CONFIG,
  type ChannelType,
  type ContentType,
  type TTSConfig,
  type RemotionConfig,
  type Topic,
} from '@/lib/types';

export default function TopicsPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selectedChannels, setSelectedChannels] = useState<ChannelType[]>([]);
  const [ttsConfig, setTtsConfig] = useState<TTSConfig>(DEFAULT_TTS_CONFIG);
  const [remotionConfig, setRemotionConfig] = useState<RemotionConfig>(DEFAULT_REMOTION_CONFIG);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [contentDesc, setContentDesc] = useState('');

  useEffect(() => {
    fetch('/api/topics')
      .then((r) => r.json())
      .then((d) => setTopics(d.topics || []))
      .catch(() => {});
  }, []);

  const toggleChannel = (ch: ChannelType) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const channelsByType = (type: ContentType) =>
    (Object.entries(CHANNEL_INFO) as [ChannelType, (typeof CHANNEL_INFO)[ChannelType]][]).filter(
      ([, info]) => info.type === type
    );

  const handleSubmit = async () => {
    const payload = {
      title,
      description,
      channels: selectedChannels,
      ttsConfig,
      remotionConfig,
      contentDescription: contentDesc,
      bulkTopics: isBulkMode
        ? bulkText.split('\n').filter((l) => l.trim())
        : undefined,
    };
    try {
      const res = await fetch('/api/topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setTopics((prev) => [data.topic, ...prev].filter(Boolean));
        setTitle('');
        setDescription('');
        setBulkText('');
        setContentDesc('');
      }
    } catch {
      // error handling
    }
  };

  const handleGenerate = async () => {
    try {
      await fetch('/api/pipeline/start', { method: 'POST' });
    } catch {
      // error handling
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
      generating: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
      ready: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
      published: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
      failed: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400',
    };
    return styles[status] || styles.pending;
  };

  const typeLabel: Record<ContentType, string> = {
    blog: '블로그',
    feed: '피드',
    video: '영상',
  };

  return (
    <>
      <Header title="주제 관리" />
      <div className="p-8 space-y-6">
        {/* Header actions */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">
              콘텐츠 주제 관리
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Gemini AI로 콘텐츠를 자동 생성합니다.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setIsBulkMode(!isBulkMode)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-lg text-sm font-bold transition-colors"
            >
              <span className="material-symbols-outlined text-sm">
                {isBulkMode ? 'edit' : 'format_list_bulleted'}
              </span>
              {isBulkMode ? '단일 입력' : '대량 생성'}
            </button>
            <button
              onClick={handleGenerate}
              className="flex items-center gap-2 px-4 py-2 bg-[#123ede] hover:bg-[#123ede]/90 text-white rounded-lg text-sm font-bold transition-colors shadow-lg shadow-[#123ede]/20"
            >
              <span className="material-symbols-outlined text-sm">
                auto_awesome
              </span>
              AI로 생성
            </button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Left: Form */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            {/* Topic Input */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  edit_note
                </span>
                주제 입력
              </h3>

              {isBulkMode ? (
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    대량 주제 (한 줄에 하나씩)
                  </label>
                  <textarea
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    rows={6}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                    placeholder="각 줄에 주제를 하나씩 입력하세요&#10;예: AI 자동화의 미래&#10;생산성 향상 팁 5가지"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                      주제 제목
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                      placeholder="콘텐츠 주제를 입력하세요"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                      설명
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                      placeholder="주제에 대한 상세 설명"
                    />
                  </div>
                </div>
              )}

              {/* Content description */}
              <div className="mt-4">
                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                  콘텐츠 설명란
                </label>
                <textarea
                  value={contentDesc}
                  onChange={(e) => setContentDesc(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                  placeholder="콘텐츠 설명에 들어갈 텍스트 (해시태그, 링크 등)"
                />
              </div>
            </section>

            {/* Channel Selection */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  upload_file
                </span>
                대상 채널 선택
              </h3>

              {(['blog', 'feed', 'video'] as ContentType[]).map((type) => (
                <div key={type} className="mb-4">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">
                    {typeLabel[type]} 채널
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {channelsByType(type).map(([ch, info]) => (
                      <label
                        key={ch}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all',
                          selectedChannels.includes(ch)
                            ? 'border-[#123ede] bg-[#123ede]/5'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selectedChannels.includes(ch)}
                          onChange={() => toggleChannel(ch)}
                          className="rounded border-slate-300 dark:border-slate-700 text-[#123ede] focus:ring-[#123ede]"
                        />
                        <span className="material-symbols-outlined text-slate-500">
                          {info.icon}
                        </span>
                        <span className="text-sm font-medium">{info.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              className="w-full py-3 bg-[#123ede] hover:bg-[#123ede]/90 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-[#123ede]/20"
            >
              주제 추가
            </button>
          </div>

          {/* Right: TTS + Remotion + Queue */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {/* TTS Settings */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  record_voice_over
                </span>
                TTS 음성 설정
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    음성 선택
                  </label>
                  <select
                    value={ttsConfig.voice}
                    onChange={(e) =>
                      setTtsConfig({ ...ttsConfig, voice: e.target.value })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                  >
                    <option value="ko-KR-Wavenet-A">여성 A (Wavenet)</option>
                    <option value="ko-KR-Wavenet-B">남성 A (Wavenet)</option>
                    <option value="ko-KR-Wavenet-C">여성 B (Wavenet)</option>
                    <option value="ko-KR-Wavenet-D">남성 B (Wavenet)</option>
                    <option value="ko-KR-Neural2-A">여성 (Neural2)</option>
                    <option value="ko-KR-Neural2-B">남성 (Neural2)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    속도: {ttsConfig.speed.toFixed(1)}x
                  </label>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={ttsConfig.speed}
                    onChange={(e) =>
                      setTtsConfig({
                        ...ttsConfig,
                        speed: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#123ede]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    피치: {ttsConfig.pitch}
                  </label>
                  <input
                    type="range"
                    min={-10}
                    max={10}
                    step={1}
                    value={ttsConfig.pitch}
                    onChange={(e) =>
                      setTtsConfig({
                        ...ttsConfig,
                        pitch: parseInt(e.target.value),
                      })
                    }
                    className="w-full accent-[#123ede]"
                  />
                </div>
              </div>
            </section>

            {/* Remotion Settings */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  movie_edit
                </span>
                Remotion 영상 설정
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    전환 효과
                  </label>
                  <select
                    value={remotionConfig.transition}
                    onChange={(e) =>
                      setRemotionConfig({
                        ...remotionConfig,
                        transition: e.target.value as RemotionConfig['transition'],
                      })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-[#123ede] focus:border-[#123ede]"
                  >
                    <option value="crossfade">크로스페이드</option>
                    <option value="slide">슬라이드</option>
                    <option value="zoom">줌</option>
                    <option value="none">없음</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    모션 강도: {remotionConfig.motionIntensity}%
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={remotionConfig.motionIntensity}
                    onChange={(e) =>
                      setRemotionConfig({
                        ...remotionConfig,
                        motionIntensity: parseInt(e.target.value),
                      })
                    }
                    className="w-full accent-[#123ede]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    자막 크기
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['small', 'medium', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() =>
                          setRemotionConfig({
                            ...remotionConfig,
                            subtitleSize: sz,
                          })
                        }
                        className={cn(
                          'px-3 py-2 text-xs font-bold border-2 rounded-lg transition-colors',
                          remotionConfig.subtitleSize === sz
                            ? 'border-[#123ede] bg-[#123ede]/5 text-[#123ede]'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        )}
                      >
                        {sz === 'small' ? '작게' : sz === 'medium' ? '보통' : '크게'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">
                    화면 비율
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['9:16', '16:9', '1:1'] as const).map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() =>
                          setRemotionConfig({
                            ...remotionConfig,
                            aspectRatio: ratio,
                          })
                        }
                        className={cn(
                          'px-3 py-2 text-xs font-bold border-2 rounded-lg transition-colors',
                          remotionConfig.aspectRatio === ratio
                            ? 'border-[#123ede] bg-[#123ede]/5 text-[#123ede]'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        )}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Topic Queue Table */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <h3 className="font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-[#123ede]">
                list_alt
              </span>
              주제 대기열
            </h3>
            <span className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500">
              {topics.length}개 주제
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
                      등록된 주제가 없습니다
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
                      <span
                        className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          statusBadge(topic.status)
                        )}
                      >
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
    </>
  );
}
