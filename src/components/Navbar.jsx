import React from 'react';
import {
  CalendarDays,
  MapPin,
  Smartphone,
  ListChecks,
  Sun,
  Moon,
  RefreshCw,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'daily', label: 'Bugün', icon: CalendarDays },
  { id: 'locations', label: 'Lokasyonlar', icon: MapPin },
  { id: 'data', label: 'Cihaz & Veri', icon: Smartphone },
  { id: 'guide', label: 'Rehber', icon: ListChecks },
];

export default function Navbar({
  activeTab,
  onChangeTab,
  theme,
  onToggleTheme,
  syncState,
}) {
  return (
    <>
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#15181e]/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-4">
          {/* Brand + Sync dot */}
          <div className="flex items-center gap-2.5">
            <span className="text-[15px] font-bold tracking-tight text-neutral-900 dark:text-white">
              Yorum Takip
            </span>
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
              title={
                syncState === 'saving'
                  ? 'Kaydediliyor'
                  : syncState === 'error'
                    ? 'Bağlantı hatası'
                    : 'Canlı senkronize'
              }
            >
              {syncState === 'saving' ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin text-amber-500" />
                  <span className="hidden sm:inline">Kaydediliyor</span>
                </>
              ) : syncState === 'error' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="hidden sm:inline text-red-600 dark:text-red-400">Hata</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="hidden sm:inline">Senkron</span>
                </>
              )}
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Tema değiştir"
            className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#15181e]/95 backdrop-blur-sm safe-pb">
        <div className="grid grid-cols-4 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'text-neutral-900 dark:text-white'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
