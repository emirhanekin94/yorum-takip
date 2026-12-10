import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Search,
  Camera,
  Smartphone,
  Mail,
  User,
  Check,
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
  accounts,
  operators,
  tasks,
  onSetTaskStatus,
}) {
  const [selectedLocationId, setSelectedLocationId] = useState('all');
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('done'); // default: yapılanlar net görünsün
  const [searchQuery, setSearchQuery] = useState('');

  const totalAccountsCount = accounts.length;

  const locationSummaries = useMemo(() => {
    const map = new Map();

    for (const loc of locations) {
      const eligibleTotal = accounts.filter((acc) => {
        if (Array.isArray(acc.excludedLocationIds) && acc.excludedLocationIds.includes(loc.id)) {
          return false;
        }
        const email = String(acc.email || '').toLowerCase();
        if (
          (email === 'gebzecekicitr@gmail.com' || email === 'gebzecekicitr@gmaiil.com') &&
          (loc.id === 'loc-gebze' || String(loc.name || '').toLowerCase().includes('gebze faruk abi'))
        ) {
          return false;
        }
        return true;
      }).length;

      map.set(loc.id, {
        id: loc.id,
        name: loc.name,
        note: loc.note || '',
        doneCount: 0,
        photoDoneCount: 0,
        pendingCount: 0,
        eligibleTotal,
        usedEmails: new Set(),
      });
    }

    for (const t of tasks) {
      if (!map.has(t.locationId)) {
        map.set(t.locationId, {
          id: t.locationId,
          name: t.locationName || 'Arşiv Lokasyon',
          note: '',
          doneCount: 0,
          photoDoneCount: 0,
          pendingCount: 0,
          eligibleTotal: totalAccountsCount,
          usedEmails: new Set(),
        });
      }
      const entry = map.get(t.locationId);
      if (t.status === 'done') {
        entry.doneCount += 1;
        if (t.requiresPhoto) entry.photoDoneCount += 1;
        entry.usedEmails.add(String(t.accountEmail || '').toLowerCase());
      } else {
        entry.pendingCount += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.doneCount - a.doneCount);
  }, [locations, accounts, tasks, totalAccountsCount]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...tasks]
      .filter((t) => {
        if (selectedLocationId !== 'all' && t.locationId !== selectedLocationId) {
          return false;
        }
        if (operatorFilter !== 'all' && t.operatorId !== operatorFilter) {
          return false;
        }
        if (statusFilter !== 'all' && t.status !== statusFilter) {
          return false;
        }
        if (q) {
          const text = [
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
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const d = (b.date || '').localeCompare(a.date || '');
        if (d !== 0) return d;
        return (b.time || '').localeCompare(a.time || '');
      });
  }, [tasks, selectedLocationId, operatorFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Section Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-white">
            İşletmeler &amp; Yorum Geçmişi
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Detayları görmek için bir işletmeye dokunun.
          </p>
        </div>
        {selectedLocationId !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedLocationId('all')}
            className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Tümü
          </button>
        )}
      </div>

      {/* Location Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {locationSummaries.map((loc) => {
          const isSelected = selectedLocationId === loc.id;
          const remainingEmails = Math.max(0, loc.eligibleTotal - loc.usedEmails.size);
          return (
            <button
              key={loc.id}
              type="button"
              onClick={() => setSelectedLocationId(isSelected ? 'all' : loc.id)}
              className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white'
                  : 'bg-white border-neutral-200 hover:border-neutral-400 dark:bg-[#15181e] dark:border-neutral-800 dark:hover:border-neutral-600'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-sm truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{loc.name}</span>
                  </div>
                  {loc.note && (
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        isSelected ? 'opacity-75' : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {loc.note}
                    </div>
                  )}
                </div>
                <span
                  className={`font-mono-num text-xs font-bold px-2.5 py-1 rounded-md shrink-0 ${
                    isSelected
                      ? 'bg-white/15 dark:bg-neutral-900/15'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {loc.doneCount} yorum
                </span>
              </div>

              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 pt-2.5 border-t text-[11px] ${
                  isSelected
                    ? 'border-white/15 dark:border-neutral-900/15 opacity-85'
                    : 'border-neutral-100 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <span>Fotoğraflı: {loc.photoDoneCount}</span>
                <span>•</span>
                <span>Kalan mail: {remainingEmails}/{loc.eligibleTotal}</span>
                {loc.pendingCount > 0 && (
                  <>
                    <span>•</span>
                    <span>+{loc.pendingCount} bekleyen</span>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Mail, telefon, kişi veya işletme ara..."
            className="w-full h-10 pl-9 pr-3 rounded-lg text-sm bg-white dark:bg-[#15181e] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <select
            value={operatorFilter}
            onChange={(e) => setOperatorFilter(e.target.value)}
            className="h-10 px-3 rounded-lg text-xs sm:text-sm bg-white dark:bg-[#15181e] border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="all">Tüm Kişiler</option>
            {operators.map((op) => (
              <option key={op.id} value={op.id}>
                {op.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-lg text-xs sm:text-sm bg-white dark:bg-[#15181e] border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="done">Yapılanlar</option>
            <option value="pending">Planlı (Yapılmadı)</option>
            <option value="all">Tümü</option>
          </select>
        </div>
      </div>

      {/* Detailed Records */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span className="font-medium">Kayıt Listesi</span>
          <span className="font-mono-num">{filteredTasks.length} kayıt</span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="py-10 px-4 text-center text-sm text-neutral-500 dark:text-neutral-400">
            Bu filtrede kayıt bulunamadı.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {filteredTasks.map((t) => {
              const isDone = t.status === 'done';
              return (
                <div
                  key={t.id}
                  className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="font-semibold text-sm text-neutral-900 dark:text-white">
                        {t.locationName}
                      </span>
                      {t.requiresPhoto && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                          <Camera className="w-3 h-3" />
                          Fotoğraflı
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1 font-medium text-neutral-800 dark:text-neutral-200">
                        <User className="w-3.5 h-3.5 text-neutral-400" />
                        {t.operatorName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5 text-neutral-400" />
                        {t.deviceName}
                      </span>
                      <span className="inline-flex items-center gap-1 break-all">
                        <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        {t.accountEmail}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1 sm:pt-0">
                    <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
                      {t.isLegacy
                        ? 'Başlangıç kaydı'
                        : `${formatDateTR(t.date)} • ${t.time}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (isDone) {
                          const ok = window.confirm(
                            `${t.accountEmail} (${t.locationName}) kaydını "Bekliyor" durumuna geri almak istiyor musunuz?`
                          );
                          if (!ok) return;
                        }
                        onSetTaskStatus(t.id, isDone ? 'pending' : 'done');
                      }}
                      className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3" />}
                      {isDone ? 'Yapıldı' : 'Bekliyor'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
