import React from 'react';
import { CheckCircle2, Clock3, Smartphone, Layers } from 'lucide-react';

export default function ProgressStats({
  totalCount,
  doneCount,
  pendingCount,
  activeDevicesCount,
  allTimeDoneCount,
  scopeLabel,
}) {
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <section className="space-y-3">
      {/* Main Progress Card */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Günlük İlerleme ({scopeLabel})
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-mono-time">
                {doneCount}/{totalCount}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Tamamlandı
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs text-slate-400 dark:text-slate-500 block">
                Tüm Zamanlar Toplam
              </span>
              <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {allTimeDoneCount} Yapılan Görev
              </span>
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl text-sm font-bold font-mono-time ${
                percent === 100 && totalCount > 0
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
              }`}
            >
              %{percent}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              percent === 100 && totalCount > 0
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : 'bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Mini KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Planlanan</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white font-mono-time">
                {totalCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">Yapıldı</div>
              <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300 font-mono-time">
                {doneCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30">
            <Clock3 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-amber-700/80 dark:text-amber-400/80">Bekleyen</div>
              <div className="text-sm font-bold text-amber-700 dark:text-amber-300 font-mono-time">
                {pendingCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <Smartphone className="w-4 h-4 text-sky-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Kayıtlı Cihaz</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white font-mono-time">
                {activeDevicesCount}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
