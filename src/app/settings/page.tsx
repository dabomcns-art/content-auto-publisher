'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { cn } from '@/lib/utils';
import { CHANNEL_INFO, type ChannelType, type ContentType } from '@/lib/types';

interface ApiKeyField {
  key: string;
  label: string;
  placeholder: string;
}

const API_KEYS: ApiKeyField[] = [
  { key: 'GEMINI_API_KEY', label: 'Google Gemini API Key', placeholder: 'AIza...' },
  { key: 'GOOGLE_TTS_API_KEY', label: 'Google TTS API Key', placeholder: 'AIza...' },
  { key: 'YOUTUBE_CLIENT_SECRET', label: 'YouTube Client Secret', placeholder: 'Client Secret JSON path' },
  { key: 'INSTAGRAM_ACCESS_TOKEN', label: 'Instagram Access Token', placeholder: 'IGQ...' },
  { key: 'FACEBOOK_ACCESS_TOKEN', label: 'Facebook Access Token', placeholder: 'EAA...' },
  { key: 'TIKTOK_ACCESS_TOKEN', label: 'TikTok Access Token', placeholder: 'act...' },
  { key: 'NAVER_CLIENT_ID', label: 'Naver Client ID', placeholder: 'Client ID' },
  { key: 'NAVER_CLIENT_SECRET', label: 'Naver Client Secret', placeholder: 'Client Secret' },
  { key: 'WORDPRESS_API_URL', label: 'WordPress API URL', placeholder: 'https://...' },
  { key: 'WORDPRESS_AUTH_TOKEN', label: 'WordPress Auth Token', placeholder: 'Token' },
  { key: 'BLOGGER_API_KEY', label: 'Blogger API Key', placeholder: 'AIza...' },
  { key: 'LINKEDIN_ACCESS_TOKEN', label: 'LinkedIn Access Token', placeholder: 'AQV...' },
  { key: 'PINTEREST_ACCESS_TOKEN', label: 'Pinterest Access Token', placeholder: 'pina_...' },
  { key: 'THREADS_ACCESS_TOKEN', label: 'Threads Access Token', placeholder: 'THD...' },
  { key: 'X_API_KEY', label: 'X (Twitter) API Key', placeholder: 'API Key' },
  { key: 'X_API_SECRET', label: 'X (Twitter) API Secret', placeholder: 'API Secret' },
];

interface DependencyStatus {
  name: string;
  status: 'ok' | 'missing' | 'error';
  version?: string;
}

export default function SettingsPage() {
  const [apiKeys, setApiKeys] = useState<Record<string, string>>({});
  const [channelStates, setChannelStates] = useState<Record<ChannelType, boolean>>({} as Record<ChannelType, boolean>);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [dependencies] = useState<DependencyStatus[]>([
    { name: 'Node.js', status: 'ok', version: '20.x' },
    { name: 'FFmpeg', status: 'ok', version: '6.0' },
    { name: 'Remotion', status: 'ok', version: '4.0' },
    { name: 'better-sqlite3', status: 'ok', version: '12.x' },
  ]);

  useEffect(() => {
    // Initialize channel states
    const initial: Record<string, boolean> = {};
    for (const ch of Object.keys(CHANNEL_INFO)) {
      initial[ch] = false;
    }
    setChannelStates(initial as Record<ChannelType, boolean>);

    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.apiKeys) setApiKeys(d.apiKeys);
        if (d.channels) setChannelStates(d.channels);
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKeys, channels: channelStates }),
      });
    } catch {
      // error handling
    } finally {
      setSaving(false);
    }
  };

  const toggleKeyVisibility = (key: string) => {
    setShowKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const typeLabel: Record<ContentType, string> = {
    blog: '블로그',
    feed: '피드',
    video: '영상',
  };

  return (
    <>
      <Header title="설정" />
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">설정</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              API 키, 채널 설정, 시스템 의존성을 관리합니다.
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className={cn(
              'flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg',
              saving
                ? 'bg-slate-500 cursor-not-allowed text-white'
                : 'bg-[#123ede] hover:bg-[#123ede]/90 text-white shadow-[#123ede]/20'
            )}
          >
            <span className="material-symbols-outlined text-sm">save</span>
            {saving ? '저장 중...' : '설정 저장'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* API Keys */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#123ede]">
                    key
                  </span>
                  API 키 설정
                </h3>
                <p className="text-[10px] text-slate-500 mt-1">
                  각 서비스의 API 키를 입력하세요. 키는 .env 파일에 저장됩니다.
                </p>
              </div>
              <div className="p-5 space-y-4">
                {API_KEYS.map((field) => (
                  <div key={field.key}>
                    <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">
                      {field.label}
                    </label>
                    <div className="relative">
                      <input
                        type={showKeys[field.key] ? 'text' : 'password'}
                        value={apiKeys[field.key] || ''}
                        onChange={(e) =>
                          setApiKeys((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 pr-10 text-sm focus:ring-[#123ede] focus:border-[#123ede] font-mono"
                      />
                      <button
                        onClick={() => toggleKeyVisibility(field.key)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {showKeys[field.key] ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right: Channels + Dependencies */}
          <div className="space-y-6">
            {/* Channel Config */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  tune
                </span>
                채널 활성화
              </h3>
              <div className="space-y-3">
                {(Object.entries(CHANNEL_INFO) as [ChannelType, (typeof CHANNEL_INFO)[ChannelType]][]).map(
                  ([ch, info]) => (
                    <div
                      key={ch}
                      className="flex justify-between items-center"
                    >
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-slate-400">
                          {info.icon}
                        </span>
                        <div>
                          <p className="text-sm font-bold leading-none">
                            {info.name}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {typeLabel[info.type]}
                          </p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={channelStates[ch] || false}
                          onChange={(e) =>
                            setChannelStates((prev) => ({
                              ...prev,
                              [ch]: e.target.checked,
                            }))
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#123ede]" />
                      </label>
                    </div>
                  )
                )}
              </div>
            </section>

            {/* System Dependencies */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-[#123ede]">
                  terminal
                </span>
                시스템 의존성
              </h3>
              <div className="space-y-3">
                {dependencies.map((dep) => (
                  <div
                    key={dep.name}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'size-2 rounded-full',
                          dep.status === 'ok'
                            ? 'bg-emerald-500'
                            : dep.status === 'missing'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        )}
                      />
                      <span className="text-sm font-medium">{dep.name}</span>
                    </div>
                    <span className="text-xs text-slate-500 font-mono">
                      {dep.version || dep.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
