import React from 'react';
import {
  Check,
  Clock,
  Smartphone,
  Mail,
  MapPin,
  User,
  Sparkles,
  X,
} from 'lucide-react';

export default function TaskList({
  tasks,
  onSetTaskStatus,
  onGeneratePlan,
  selectedDate,
}) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
          <Clock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          {selectedDate} için henüz görev planı yok
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          Tüm kurallara (cihaz-lokasyon sınırı, günlük limitler ve doğal saat aralıkları) uygun günlük planı tek tıkla oluşturabilirsiniz.
        </p>
        <button
          type="button"
          onClick={onGeneratePlan}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          Planı Oluştur
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-3">
      {/* Desktop Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 pl-5 pr-3">Saat</th>
                <th className="py-3.5 px-3">Operatör</th>
                <th className="py-3.5 px-3">Cihaz Adı</th>
                <th className="py-3.5 px-3">Hesap / E-posta</th>
                <th className="py-3.5 px-3">Hedef Lokasyon</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {tasks.map((task) => {
                const isDone = task.status === 'done';
                return (
                  <tr
                    key={task.id}
                    className={`transition-colors ${
                      isDone
                        ? 'bg-emerald-50/85 dark:bg-emerald-950/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/45'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Saat */}
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono-time text-sm font-semibold ${
                          isDone
                            ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                            : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 opacity-70" />
                        {task.time}
                      </span>
                    </td>

                    {/* Operatör */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          task.operatorName === 'Emirhan'
                            ? 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                            : 'bg-violet-100/80 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300'
                        }`}
                      >
                        <User className="w-3 h-3" />
                        {task.operatorName}
                      </span>
                    </td>

                    {/* Cihaz */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <Smartphone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{task.deviceName}</span>
                      </div>
                    </td>

                    {/* Hesap */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[230px]" title={task.accountEmail}>
                          {task.accountEmail}
                        </span>
                      </div>
                    </td>

                    {/* Hedef Lokasyon */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{task.locationName}</span>
                      </div>
                    </td>

                    {/* Durum Butonları */}
                    <td className="py-3.5 pl-3 pr-5 whitespace-nowrap text-right">
                      <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70">
                        <button
                          type="button"
                          onClick={() => onSetTaskStatus(task.id, 'done')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            isDone
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Yapıldı
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetTaskStatus(task.id, 'pending')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            !isDone
                              ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          Yapılmadı
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {tasks.map((task) => {
          const isDone = task.status === 'done';
          return (
            <div
              key={task.id}
              className={`rounded-2xl border p-4 transition-colors shadow-xs ${
                isDone
                  ? 'bg-emerald-50/90 border-emerald-300 dark:bg-emerald-950/35 dark:border-emerald-800/80'
                  : 'bg-white border-slate-200/80 dark:bg-slate-900 dark:border-slate-800'
              }`}
            >
              {/* Top Row: Time + Operator */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono-time text-sm font-bold ${
                    isDone
                      ? 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200'
                      : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {task.time}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    task.operatorName === 'Emirhan'
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                      : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                  }`}
                >
                  <User className="w-3 h-3" />
                  {task.operatorName}
                </span>
              </div>

              {/* Info Rows */}
              <div className="space-y-2 text-sm mb-3.5">
                <div className="flex items-start gap-2 font-semibold text-slate-900 dark:text-white">
                  <MapPin className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                  <span>{task.locationName}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Smartphone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{task.deviceName}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-xs">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{task.accountEmail}</span>
                </div>
              </div>

              {/* Status Toggle Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSetTaskStatus(task.id, 'done')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    isDone
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  Yapıldı
                </button>
                <button
                  type="button"
                  onClick={() => onSetTaskStatus(task.id, 'pending')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    !isDone
                      ? 'bg-slate-900 dark:bg-slate-700 border-slate-900 dark:border-slate-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <X className="w-4 h-4" />
                  Yapılmadı
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
