'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: '대시보드', icon: 'dashboard', href: '/' },
  { label: '주제 관리', icon: 'edit_note', href: '/topics' },
  { label: '파이프라인', icon: 'account_tree', href: '/pipeline' },
  { label: '결과', icon: 'check_circle', href: '/results' },
  { label: '스케줄', icon: 'schedule', href: '/schedule' },
  { label: '설정', icon: 'settings', href: '/settings' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-[#f6f6f8] dark:bg-[#101422] shrink-0 h-screen sticky top-0">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div className="size-10 rounded-lg bg-[#123ede] flex items-center justify-center text-white">
          <span className="material-symbols-outlined">smart_display</span>
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-tight">ContentAuto</h1>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            콘텐츠 자동 발행
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-hide">
        <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 px-3 py-2">
          메뉴
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm font-medium',
                isActive
                  ? 'bg-[#123ede]/10 text-[#123ede] border border-[#123ede]/20'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
              )}
            >
              <span
                className={cn(
                  'material-symbols-outlined',
                  !isActive && 'text-slate-500'
                )}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Action */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <Link
          href="/topics"
          className="w-full flex items-center justify-center gap-2 bg-[#123ede] hover:bg-[#123ede]/90 text-white rounded-lg h-10 text-sm font-bold transition-all"
        >
          <span className="material-symbols-outlined">add_circle</span>
          <span>새 주제 추가</span>
        </Link>
      </div>
    </aside>
  );
}
