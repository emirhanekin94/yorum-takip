import React, { useState } from 'react';
import {
  Check,
  Camera,
  Copy,
  RefreshCw,
  ArrowLeftRight,
  Smartphone,
  Mail,
  Calendar,
  Lock,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { canGeneratePlanForDate } from '../utils/scheduler.js';

export default function DailyPlanView({
  operators,
  devices,
  locations,
  selectedDate,
  onChangeDate,
  selectedOperatorId,
  onSelectOperator,
  todayTasks,
  filteredTasks,
  onGeneratePlan,
  onSetTaskStatus,
  onSwapTask,
  isGenerating,
}) {
  const [copiedId, setCopiedId] = useState(null);

  const totalCount = filteredTasks.length;
  const doneCount = filteredTasks.filter((t) => t.status === 'done').length;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  // Check if every active location already has 2 tasks for selectedDate
  const missingSlots = locations.reduce((acc, loc) => {
    const cnt = todayTasks.filter((t) => t.locationId === loc.id).length;
    return acc + Math.max(0, 2 - cnt);
  }, 0);
  const isPlanLocked = todayTasks.length > 0 && missingSlots === 0;
  const dateLock = canGeneratePlanForDate(selectedDate);
  const isBeforeCutoffLocked = !dateLock.allowed;

  const getOpStats = (opId) => {
    const list =
      opId === 'all' ? todayTasks : todayTasks.filter((t) => t.operatorId === opId);
    const done = list.filter((t) => t.status === 'done').length;
    return { done, total: list.length };
  };

  const visibleDevices =
    selectedOperatorId === 'all'
      ? devices
      : devices.filter((d) => d.operatorId === selectedOperatorId);

  const locationMap = new Map(locations.map((l) => [l.id, l]));

  const handleCopyEmail = async (taskId, email) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(taskId);
      setTimeout(() => setCopiedId((prev) => (prev === taskId ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Action Row: Date + Planı Oluştur / Plan Hazır */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex items-center w-full sm:w-auto">
          <Calendar className="w-4 h-4 text-neutral-400 absolute left-3 pointer-events-none" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="w-full sm:w-auto pl-9 pr-3 h-11 rounded-lg text-sm font-medium bg-white dark:bg-[#15181e] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
          />
        </div>

        <button
          type="button"
          onClick={onGeneratePlan}
          disabled={isGenerating || isPlanLocked || isBeforeCutoffLocked}
          title={isBeforeCutoffLocked ? dateLock.reason : undefined}
          className={`h-11 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            isPlanLocked || isBeforeCutoffLocked
              ? 'bg-neutral-200 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400 cursor-default'
              : 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 disabled:opacity-60 cursor-pointer'
          }`}
        >
          {isBeforeCutoffLocked ? (
            <>
              <Clock className="w-4 h-4" />
              {dateLock.shortLabel}
            </>
          ) : isPlanLocked ? (
            <>
              <Lock className="w-4 h-4" />
              Bugünün Planı Sabitlendi
            </>
          ) : (
            <>
              <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              {todayTasks.length > 0 ? 'Eksik İşletmeleri Planla' : 'Planı Oluştur'}
            </>
          )}
        </button>
      </div>

      {/* Operator Segmented Filter */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-neutral-200/70 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => onSelectOperator('all')}
          className={`h-10 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            selectedOperatorId === 'all'
              ? 'bg-white dark:bg-[#1d2129] text-neutral-900 dark:text-white shadow-2xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          Tümü{' '}
          <span className="font-mono-num text-[11px] opacity-70">
            ({getOpStats('all').done}/{getOpStats('all').total})
          </span>
        </button>

        {operators.map((op) => {
          const stats = getOpStats(op.id);
          const active = selectedOperatorId === op.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => onSelectOperator(op.id)}
              className={`h-10 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#1d2129] text-neutral-900 dark:text-white shadow-2xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {op.name}{' '}
              <span className="font-mono-num text-[11px] opacity-70">
                ({stats.done}/{stats.total})
              </span>
            </button>
          );
        })}
      </div>

      {/* Slim Progress Row */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] px-4 py-3">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-neutral-600 dark:text-neutral-400">
            Günlük İlerleme
          </span>
          <span className="font-mono-num font-semibold text-neutral-900 dark:text-white">
            {doneCount}/{totalCount} Tamamlandı ({percent}%)
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {selectedOperatorId !== 'all' && visibleDevices.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80">
            <span className="text-[11px] text-neutral-400 mr-0.5">Cihazlar:</span>
            {visibleDevices.map((d) => (
              <span
                key={d.id}
                className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-medium"
              >
                {d.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#15181e] py-12 px-4 text-center">
          <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            {selectedDate} için görev bulunmuyor
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Yukarıdaki &quot;Planı Oluştur&quot; butonuna basarak bu günün görevlerini oluşturabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const isDone = task.status === 'done';
            const isCopied = copiedId === task.id;

            return (
              <div
                key={task.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isDone
                    ? 'bg-emerald-50/80 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-900/70'
                    : 'bg-white border-neutral-200 dark:bg-[#15181e] dark:border-neutral-800'
                }`}
              >
                {/* Top Row: Time + Operator + Photo Badge + Desktop Actions */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono-num text-sm font-bold text-neutral-900 dark:text-white">
                      {task.time}
                    </span>
                    <span className="text-neutral-300 dark:text-neutral-700">•</span>
                    <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      {task.operatorName}
                    </span>
                    {task.requiresPhoto && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                        <Camera className="w-3 h-3" />
                        Fotoğraflı
                      </span>
                    )}
                  </div>

                  {/* Mobile quick Swap button (only if pending) */}
                  {!isDone && (
                    <button
                      type="button"
                      onClick={() => onSwapTask(task.id)}
                      title="Başka telefon / mail ile değiştir"
                      className="sm:hidden h-8 px-2.5 rounded-lg text-[11px] font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Değiştir
                    </button>
                  )}

                  {/* Desktop inline status + swap buttons */}
                  <div className="hidden sm:flex items-center gap-1.5">
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => onSwapTask(task.id)}
                        title="Cihaz müsait değilse başka telefon ve mail getir"
                        className="h-8 px-2.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        Değiştir
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'done')}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-emerald-500'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Yapıldı
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'pending')}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        !isDone
                          ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-neutral-700 dark:border-neutral-600'
                          : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      Yapılmadı
                    </button>
                  </div>
                </div>

                {/* Business Name + Direct Review Link */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="text-[15px] font-semibold text-neutral-900 dark:text-white">
                    {task.locationName}
                  </div>
                  {(() => {
                    const url = locationMap.get(task.locationId)?.reviewUrl || task.reviewUrl;
                    if (!url) return null;
                    return (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Yoruma Git
                      </a>
                    );
                  })()}
                </div>

                {/* Device + Email (with 1-tap copy) */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 text-xs text-neutral-600 dark:text-neutral-400">
                  <div className="inline-flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
                    <Smartphone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span>{task.deviceName}</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span className="truncate select-all">{task.accountEmail}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyEmail(task.id, task.accountEmail)}
                      className="ml-1 px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {isCopied ? 'Kopyalandı' : 'Kopyala'}
                    </button>
                  </div>
                </div>

                {/* Mobile Full-Width Touch Buttons */}
                <div className="grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 sm:hidden">
                  <button
                    type="button"
                    onClick={() => onSetTaskStatus(task.id, 'done')}
                    className={`h-10 rounded-lg text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isDone
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    Yapıldı
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTaskStatus(task.id, 'pending')}
                    className={`h-10 rounded-lg text-xs font-semibold border inline-flex items-center justify-center transition-colors cursor-pointer ${
                      !isDone
                        ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-neutral-700 dark:border-neutral-600'
                        : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    Yapılmadı
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
