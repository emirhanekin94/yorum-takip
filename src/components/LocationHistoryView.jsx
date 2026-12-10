import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Search,
  CheckCircle2,
  Clock3,
  Smartphone,
  Mail,
  User,
  Calendar,
  Filter,
  X,
} from 'lucide-react';

function formatDateTR(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export default function LocationHistoryView({
  locations,
  devices,
  operators,
  tasks,
  onSetTaskStatus,
}) {
  const [selectedLocationId, setSelectedLocationId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // all | done | pending
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const totalDevicesCount = devices.length;

  // Build per-location summary across all time
  const locationSummaries = useMemo(() => {
    const map = new Map();

    // Initialize with all configured locations
    for (const loc of locations) {
      map.set(loc.id, {
        id: loc.id,
        name: loc.name,
        note: loc.note || '',
        doneCount: 0,
        pendingCount: 0,
        usedDeviceIds: new Set(),
        lastTaskDate: null,
        lastTaskTime: null,
      });
    }

    // Also include historical tasks for locations that might have been removed later
    for (const t of tasks) {
      if (!map.has(t.locationId)) {
        map.set(t.locationId, {
          id: t.locationId,
          name: t.locationName || 'Silinmiş Lokasyon',
          note: 'Arşiv',
          doneCount: 0,
          pendingCount: 0,
          usedDeviceIds: new Set(),
          lastTaskDate: null,
          lastTaskTime: null,
        });
      }
      const entry = map.get(t.locationId);
      if (t.status === 'done') {
        entry.doneCount += 1;
        entry.usedDeviceIds.add(t.deviceId);
        const key = `${t.date} ${t.time}`;
        const prevKey = entry.lastTaskDate
          ? `${entry.lastTaskDate} ${entry.lastTaskTime}`
          : '';
        if (key > prevKey) {
          entry.lastTaskDate = t.date;
          entry.lastTaskTime = t.time;
        }
      } else {
        entry.pendingCount += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.doneCount - a.doneCount);
  }, [locations, tasks]);

  // Filtered detailed history records (newest first)
  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return [...tasks]
      .filter((t) => {
        if (selectedLocationId !== 'all' && t.locationId !== selectedLocationId) {
          return false;
        }
        if (statusFilter !== 'all' && t.status !== statusFilter) {
          return false;
        }
        if (operatorFilter !== 'all' && t.operatorId !== operatorFilter) {
          return false;
        }
        if (q) {
          const hay = [
            t.locationName,
            t.operatorName,
            t.deviceName,
            t.accountEmail,
            t.date,
            t.time,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmpDate = (b.date || '').localeCompare(a.date || '');
        if (cmpDate !== 0) return cmpDate;
        return (b.time || '').localeCompare(a.time || '');
      });
  }, [tasks, selectedLocationId, statusFilter, operatorFilter, searchQuery]);

  const totalDoneAllTime = tasks.filter((t) => t.status === 'done').length;
  const totalPendingAllTime = tasks.filter((t) => t.status !== 'done').length;

  return (
    <div className="space-y-6">
      {/* Top Overview Banner */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-500" />
              Lokasyon Bazlı Toplam Görev &amp; Yorum Raporu
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Her lokasyona toplam kaç görev yapıldığını ve kim, hangi cihazdan, hangi maille, ne zaman işlem yaptığını inceleyin.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60">
              <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Toplam Yapılan
              </div>
              <div className="text-xl font-bold text-emerald-700 dark:text-emerald-300 font-mono-time">
                {totalDoneAllTime}
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60">
              <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                Planlı / Bekleyen
              </div>
              <div className="text-xl font-bold text-amber-700 dark:text-amber-300 font-mono-time">
                {totalPendingAllTime}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Location Summary Cards Grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Lokasyon Özeti (Detayları filtrelemek için lokasyona tıklayın)
          </h3>
          {selectedLocationId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedLocationId('all')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Tüm Lokasyonları Göster
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {locationSummaries.map((loc) => {
            const isSelected = selectedLocationId === loc.id;
            const usedCount = loc.usedDeviceIds.size;
            const capacityPct =
              totalDevicesCount > 0
                ? Math.min(100, Math.round((usedCount / totalDevicesCount) * 100))
                : 0;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() =>
                  setSelectedLocationId(isSelected ? 'all' : loc.id)
                }
                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/20 dark:bg-indigo-950/40 dark:border-indigo-500'
                    : 'bg-white border-slate-200/80 hover:border-indigo-300 dark:bg-slate-900 dark:border-slate-800 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {loc.name}
                    </div>
                    {loc.note && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {loc.note}
                      </div>
                    )}
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold font-mono-time shrink-0">
                    {loc.doneCount} Yapıldı
                  </div>
                </div>

                {/* Device Usage Bar (Rule 1 visual capacity) */}
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="w-3 h-3" />
                      Kullanılan Cihaz: {usedCount}/{totalDevicesCount}
                    </span>
                    {loc.pendingCount > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        +{loc.pendingCount} bekleyen
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${capacityPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center justify-between">
                    <span>
                      Son işlem:{' '}
                      {loc.lastTaskDate
                        ? `${formatDateTR(loc.lastTaskDate)} • ${loc.lastTaskTime}`
                        : 'Henüz yok'}
                    </span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                      {isSelected ? 'Seçili' : 'Detay →'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detailed Audit Log Section */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center gap-3 justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Detaylı Görev Geçmişi
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-mono-time bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {filteredTasks.length} kayıt
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px] sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Lokasyon, mail, cihaz, kişi ara..."
                className="w-full sm:w-60 pl-9 pr-3 py-1.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {/* Operator Filter */}
            <select
              value={operatorFilter}
              onChange={(e) => setOperatorFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="all">Tüm Operatörler</option>
              {operators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="all">Tüm Durumlar</option>
              <option value="done">Sadece Yapılanlar</option>
              <option value="pending">Sadece Bekleyenler</option>
            </select>
          </div>
        </div>

        {/* Table / Empty State */}
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Seçili filtrelere uygun görev kaydı bulunamadı.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 pl-5 pr-3">Tarih &amp; Saat</th>
                    <th className="py-3 px-3">Hedef Lokasyon</th>
                    <th className="py-3 px-3">Kim (Operatör)</th>
                    <th className="py-3 px-3">Hangi Telefon / Cihaz</th>
                    <th className="py-3 px-3">Hangi Mail (Hesap)</th>
                    <th className="py-3 pl-3 pr-5 text-right">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredTasks.map((t) => {
                    const isDone = t.status === 'done';
                    return (
                      <tr
                        key={t.id}
                        className={`transition-colors ${
                          isDone
                            ? 'bg-emerald-50/45 dark:bg-emerald-950/20'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                        }`}
                      >
                        <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                          <div className="flex items-center gap-2 font-mono-time text-xs font-semibold text-slate-800 dark:text-slate-200">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{formatDateTR(t.date)}</span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                              {t.time}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span>{t.locationName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              t.operatorName === 'Emirhan'
                                ? 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                                : 'bg-violet-100/80 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300'
                            }`}
                          >
                            <User className="w-3 h-3" />
                            {t.operatorName}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{t.deviceName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate max-w-[240px]" title={t.accountEmail}>
                              {t.accountEmail}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pl-3 pr-5 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onSetTaskStatus(t.id, isDone ? 'pending' : 'done')
                            }
                            title="Durumu değiştirmek için tıklayın"
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              isDone
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/70'
                            }`}
                          >
                            {isDone ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Yapıldı
                              </>
                            ) : (
                              <>
                                <Clock3 className="w-3.5 h-3.5" />
                                Bekliyor
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {filteredTasks.map((t) => {
                const isDone = t.status === 'done';
                return (
                  <div
                    key={t.id}
                    className={`p-4 space-y-2 ${
                      isDone ? 'bg-emerald-50/45 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-time text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {formatDateTR(t.date)} • {t.time}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onSetTaskStatus(t.id, isDone ? 'pending' : 'done')
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                        }`}
                      >
                        {isDone ? 'Yapıldı' : 'Bekliyor'}
                      </button>
                    </div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                      {t.locationName}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <User className="w-3.5 h-3.5 text-indigo-500" />
                        {t.operatorName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                        {t.deviceName}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.accountEmail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
