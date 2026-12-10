import React from 'react';
import { Users, User, Smartphone } from 'lucide-react';

export default function OperatorTabs({
  operators,
  selectedOperatorId,
  onSelectOperator,
  devices,
  todayTasks,
}) {
  const getTaskStats = (opId) => {
    const list =
      opId === 'all'
        ? todayTasks
        : todayTasks.filter((t) => t.operatorId === opId);
    const done = list.filter((t) => t.status === 'done').length;
    return { total: list.length, done };
  };

  const visibleDevices =
    selectedOperatorId === 'all'
      ? devices
      : devices.filter((d) => d.operatorId === selectedOperatorId);

  const operatorNameMap = new Map(operators.map((o) => [o.id, o.name]));

  const deviceTaskCountMap = new Map();
  for (const t of todayTasks) {
    const prev = deviceTaskCountMap.get(t.deviceId) || { total: 0, done: 0 };
    prev.total += 1;
    if (t.status === 'done') prev.done += 1;
    deviceTaskCountMap.set(t.deviceId, prev);
  }

  return (
    <section className="space-y-3">
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectOperator('all')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
            selectedOperatorId === 'all'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Tümü</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-mono-time ${
              selectedOperatorId === 'all'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {getTaskStats('all').done}/{getTaskStats('all').total}
          </span>
        </button>

        {operators.map((op) => {
          const stats = getTaskStats(op.id);
          const isActive = selectedOperatorId === op.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => onSelectOperator(op.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <User className="w-4 h-4" />
              <span>{op.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-mono-time ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {stats.done}/{stats.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Operator's Devices Strip */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5">
          <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
          <span>
            {selectedOperatorId === 'all'
              ? `Tüm Ekip Cihazları (${visibleDevices.length})`
              : `${operatorNameMap.get(selectedOperatorId) || ''} Cihazları (${visibleDevices.length})`}
          </span>
        </div>

        {visibleDevices.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Henüz cihaz eklenmemiş. Sağ üstten &quot;Ayarlar / Veri Ekle&quot; ile cihaz ekleyebilirsiniz.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {visibleDevices.map((dev) => {
              const counts = deviceTaskCountMap.get(dev.id) || { total: 0, done: 0 };
              const opName = operatorNameMap.get(dev.operatorId);
              const allDone = counts.total > 0 && counts.done === counts.total;

              return (
                <div
                  key={dev.id}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border transition-colors ${
                    allDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800/70 dark:text-emerald-300'
                      : 'bg-slate-50 border-slate-200/80 text-slate-700 dark:bg-slate-800/70 dark:border-slate-700/80 dark:text-slate-200'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 opacity-70 shrink-0" />
                  <span className="font-medium">{dev.name}</span>
                  {selectedOperatorId === 'all' && opName && (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      ({opName})
                    </span>
                  )}
                  <span
                    className={`px-1.5 py-0.5 rounded-md font-mono-time text-[11px] font-semibold ${
                      counts.total === 0
                        ? 'bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                        : allDone
                          ? 'bg-emerald-200/80 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200'
                          : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    {counts.done}/{counts.total}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
