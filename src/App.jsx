import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import DailyPlanView from './components/DailyPlanView.jsx';
import LocationHistoryView from './components/LocationHistoryView.jsx';
import ManageDataView from './components/ManageDataView.jsx';
import ChecklistView from './components/ChecklistView.jsx';
import { fetchAppData, saveAppData } from './services/api.js';
import {
  generateDailyPlan,
  swapTaskAccount,
  getTodayDateString,
  parseTimeToMinutes,
} from './utils/scheduler.js';

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState('synced');

  const [activeTab, setActiveTab] = useState(
    () => sessionStorage.getItem('saha-tab') || 'daily'
  );
  const [selectedDate, setSelectedDate] = useState(
    () => sessionStorage.getItem('saha-date') || getTodayDateString()
  );
  const [selectedOperatorId, setSelectedOperatorId] = useState(
    () => sessionStorage.getItem('saha-op') || 'all'
  );

  const [isEditingChecklist, setIsEditingChecklist] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState(null);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('saha-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const isSavingRef = useRef(false);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem('saha-tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    sessionStorage.setItem('saha-date', selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    sessionStorage.setItem('saha-op', selectedOperatorId);
  }, [selectedOperatorId]);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('saha-theme', theme);
  }, [theme]);

  const loadData = useCallback(
    async (silent = false) => {
      if (isSavingRef.current) return;
      try {
        const fresh = await fetchAppData();
        setData(fresh);
        setSyncState('synced');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        if (!silent) {
          showToast('Sunucuya bağlanılamadı.', 'error');
        }
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Background auto-sync every 5s when not editing forms
  useEffect(() => {
    const canPoll = () =>
      document.visibilityState === 'visible' &&
      activeTab !== 'data' &&
      !isEditingChecklist &&
      !isSavingRef.current;

    const interval = setInterval(() => {
      if (canPoll()) loadData(true);
    }, 5000);

    const onFocus = () => {
      if (canPoll()) loadData(true);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadData, activeTab, isEditingChecklist]);

  const persistData = useCallback(
    async (nextData, successMsg) => {
      setData(nextData);
      setSyncState('saving');
      isSavingRef.current = true;
      try {
        const saved = await saveAppData(nextData);
        setData(saved);
        setSyncState('synced');
        if (successMsg) showToast(successMsg, 'success');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        showToast('Kaydedilemedi, tekrar deneyin.', 'error');
      } finally {
        isSavingRef.current = false;
      }
    },
    [showToast]
  );

  const handleGeneratePlan = useCallback(async () => {
    if (!data) return;
    setIsGenerating(true);
    try {
      const result = generateDailyPlan(data, selectedDate);
      if (result.alreadyComplete) {
        showToast('Bu günün planı zaten oluşturulmuş ve sabitlenmiştir.', 'info');
        return;
      }
      if (result.generatedCount === 0) {
        showToast(
          'Uygun yeni görev üretilemedi. İşletme veya kullanılmamış mail kontrol edin.',
          'warning'
        );
        return;
      }

      const photoInfo =
        result.photoCount > 0 ? ` (${result.photoCount} fotoğraflı)` : '';
      const msg =
        result.existingCount > 0
          ? `${result.generatedCount} eksik görev eklendi${photoInfo}.`
          : `${result.generatedCount} görev oluşturuldu${photoInfo}.`;

      await persistData({ ...data, tasks: result.allTasks }, msg);
    } finally {
      setIsGenerating(false);
    }
  }, [data, selectedDate, persistData, showToast]);

  const handleSetTaskStatus = useCallback(
    async (taskId, nextStatus) => {
      if (!data) return;
      const current = (data.tasks || []).find((t) => t.id === taskId);
      if (!current || current.status === nextStatus) return;

      const nextTasks = (data.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          status: nextStatus,
          completedAt: nextStatus === 'done' ? new Date().toISOString() : null,
        };
      });
      await persistData({ ...data, tasks: nextTasks });
    },
    [data, persistData]
  );

  const handleSwapTask = useCallback(
    async (taskId) => {
      if (!data) return;
      const result = swapTaskAccount(data, taskId);
      if (!result.swapped) {
        showToast(result.reason || 'Değiştirilecek uygun cihaz/mail bulunamadı.', 'warning');
        return;
      }
      await persistData(
        { ...data, tasks: result.allTasks },
        `Değiştirildi: ${result.task.deviceName} (${result.task.accountEmail})`
      );
    },
    [data, persistData, showToast]
  );

  const handleSaveChecklist = useCallback(
    async (nextItems) => {
      if (!data) return;
      await persistData(
        { ...data, qualityChecklist: nextItems },
        'Rehber kaydedildi.'
      );
    },
    [data, persistData]
  );

  const todayTasks = useMemo(() => {
    if (!data?.tasks) return [];
    return data.tasks
      .filter((t) => t.date === selectedDate)
      .sort(
        (a, b) =>
          (a.minutes ?? parseTimeToMinutes(a.time)) -
          (b.minutes ?? parseTimeToMinutes(b.time))
      );
  }, [data, selectedDate]);

  const filteredTasks = useMemo(() => {
    if (selectedOperatorId === 'all') return todayTasks;
    return todayTasks.filter((t) => t.operatorId === selectedOperatorId);
  }, [todayTasks, selectedOperatorId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f6f8] dark:bg-[#0d0f12]">
        <p className="text-sm text-neutral-500">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f6f8] dark:bg-[#0d0f12] text-neutral-900 dark:text-neutral-100 pb-20 md:pb-10">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        syncState={syncState}
      />

      {/* Minimal Toast */}
      {toast && (
        <div className="fixed top-16 inset-x-4 sm:inset-x-auto sm:right-4 z-50 sm:max-w-sm pointer-events-none">
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium shadow-md border ${
              toast.tone === 'error'
                ? 'bg-red-600 text-white border-red-600'
                : toast.tone === 'warning'
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-neutral-900 text-white border-neutral-800 dark:bg-white dark:text-neutral-900 dark:border-neutral-200'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-5">
        {!data ? (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] p-6 text-center space-y-3">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Veriler yüklenemedi.
            </p>
            <button
              type="button"
              onClick={() => loadData(false)}
              className="h-9 px-4 rounded-lg text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 cursor-pointer"
            >
              Tekrar Dene
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'daily' && (
              <DailyPlanView
                operators={data.operators || []}
                devices={data.devices || []}
                locations={data.locations || []}
                selectedDate={selectedDate}
                onChangeDate={setSelectedDate}
                selectedOperatorId={selectedOperatorId}
                onSelectOperator={setSelectedOperatorId}
                todayTasks={todayTasks}
                filteredTasks={filteredTasks}
                onGeneratePlan={handleGeneratePlan}
                onSetTaskStatus={handleSetTaskStatus}
                onSwapTask={handleSwapTask}
                isGenerating={isGenerating}
              />
            )}

            {activeTab === 'locations' && (
              <LocationHistoryView
                locations={data.locations || []}
                accounts={data.accounts || []}
                operators={data.operators || []}
                tasks={data.tasks || []}
                onSetTaskStatus={handleSetTaskStatus}
              />
            )}

            {activeTab === 'data' && (
              <ManageDataView
                data={data}
                onUpdateData={(nextData, msg) => persistData(nextData, msg)}
              />
            )}

            {activeTab === 'guide' && (
              <ChecklistView
                items={data.qualityChecklist || []}
                onSaveItems={handleSaveChecklist}
                onEditingChange={setIsEditingChecklist}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
