'use client';

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-8 py-4 border-b border-slate-200 dark:border-slate-800 bg-[#f6f6f8] dark:bg-[#101422] sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <span className="material-symbols-outlined text-[#123ede]">
          rocket_launch
        </span>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
      <div className="flex items-center gap-6">
        <div className="relative w-64">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            search
          </span>
          <input
            className="w-full pl-10 pr-4 py-2 text-xs rounded-lg border-none bg-slate-100 dark:bg-slate-900 focus:ring-1 focus:ring-[#123ede] text-slate-900 dark:text-slate-100 placeholder-slate-400"
            placeholder="검색..."
            type="text"
          />
        </div>
        <button className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-[#123ede]/10 transition-colors">
          <span className="material-symbols-outlined">notifications</span>
        </button>
      </div>
    </header>
  );
}
