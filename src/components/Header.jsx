import React from 'react';
import {
  Calendar,
  Sparkles,
  Settings2,
  Sun,
  Moon,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
  MapPin,
} from 'lucide-react';

export default function Header({
  activeView,
  onChangeView,
  selectedDate,
  onChangeDate,
  onGeneratePlan,
  onOpenModal,
  theme,
  onToggleTheme,
  syncState,
  isGenerating,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand + Sync Badge */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  Saha Ekibi Görev Planlayıcı
                </h1>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Cihaz & Lokasyon Dağıtım Paneli</span>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  {syncState === 'saving' && (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Kaydediliyor
                    </span>
                  )}
                  {syncState === 'synced' && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      Senkronize
                    </span>
                  )}
                  {syncState === 'error' && (
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                      <AlertCircle className="w-3 h-3" />
                      Bağlantı Hatası
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Main View Switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/90 p-1 border border-slate-200/70 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => onChangeView('daily')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  activeView === 'daily'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                Günlük Plan
              </button>
              <button
                type="button"
                onClick={() => onChangeView('history')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  activeView === 'history'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                Lokasyon Raporu
              </button>
            </div>

            {/* Date Picker (relevant for Daily Plan) */}
            {activeView === 'daily' && (
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => onChangeDate(e.target.value)}
                  className="pl-8 pr-2.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            )}

            {/* Generate Plan CTA */}
            <button
              type="button"
              onClick={onGeneratePlan}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-pulse' : ''}`} />
              Planı Oluştur
            </button>

            {/* Settings / Add Data Button */}
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors cursor-pointer"
            >
              <Settings2 className="w-4 h-4" />
              <span>Ayarlar / Veri Ekle</span>
            </button>

            {/* Desktop Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
              className="hidden lg:inline-flex p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
