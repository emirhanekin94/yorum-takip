import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import ProgressStats from './components/ProgressStats.jsx';
import OperatorTabs from './components/OperatorTabs.jsx';
import TaskList from './components/TaskList.jsx';
import LocationHistoryView from './components/LocationHistoryView.jsx';
import DataModal from './components/DataModal.jsx';
import QualityChecklistDrawer from './components/QualityChecklistDrawer.jsx';
import { fetchAppData, saveAppData } from './services/api.js';
import {
  generateDailyPlan,
  getTodayDateString,
  parseTimeToMinutes,
} from './utils/scheduler.js';

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState('synced'); // synced | saving | error
  const [activeView, setActiveView] = useState('daily'); // daily | history
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedOperatorId, setSelectedOperatorId] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditingChecklist, setIsEditingChecklist] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState(null);

  // Dark / Light theme state
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('saha-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const isSavingRef = useRef(false);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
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

  const loadData = useCallback(async (silent = false) => {
    if (isSavingRef.current) return;
    try {
      const fresh = await fetchAppData();
      setData(fresh);
      setSyncState('synced');
    } catch (err) {
      console.error(err);
      setSyncState('error');
      if (!silent) {
        showToast('Sunucuya bağlanılamadı. Backend çalışıyor mu?', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // Initial load
  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Automatic background sync every 5s (keeps Emirhan & Sezer in sync)
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        !isModalOpen &&
        !isEditingChecklist &&
        !isSavingRef.current
      ) {
        loadData(true);
      }
    }, 5000);

    const onFocus = () => {
      if (!isModalOpen && !isEditingChecklist && !isSavingRef.current) {
        loadData(true);
      }
    };
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadData, isModalOpen, isEditingChecklist]);

  // Persist helper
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
        showToast('Değişiklikler kaydedilemedi!', 'error');
      } finally {
        isSavingRef.current = false;
      }
    },
    [showToast]
  );

  // Generate daily plan handler
  const handleGeneratePlan = useCallback(async () => {
    if (!data) return;
    setIsGenerating(true);
    try {
      const result = generateDailyPlan(data, selectedDate);
      if (result.generatedCount === 0 && result.preservedDoneCount === 0) {
        showToast(
          'Uygun yeni görev üretilemedi. Cihaz, hesap veya hedef lokasyon ekleyin.',
          'warning'
        );
        return;
      }

      const nextData = {
        ...data,
        tasks: result.allTasks,
      };
      const msg =
        result.preservedDoneCount > 0
          ? `${result.generatedCount} yeni görev planlandı (${result.preservedDoneCount} tamamlanan korundu).`
          : `${selectedDate} için ${result.generatedCount} görev kurallara uygun planlandı.`;

      await persistData(nextData, msg);
      setActiveView('daily');
    } finally {
      setIsGenerating(false);
    }
  }, [data, selectedDate, persistData, showToast]);

  // Toggle task done / pending
  const handleSetTaskStatus = useCallback(
    async (taskId, nextStatus) => {
      if (!data) return;
      const nextTasks = (data.tasks || []).map((t) => {
        if (t.id !== taskId) return t;
        if (t.status === nextStatus) return t;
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

  // Save quality checklist
  const handleSaveChecklist = useCallback(
    async (nextItems) => {
      if (!data) return;
      await persistData(
        { ...data, qualityChecklist: nextItems },
        'Kontrol listesi tasks.json dosyasına kaydedildi.'
      );
    },
    [data, persistData]
  );

  // Derived data for selected date & operator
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

  const filteredTodayTasks = useMemo(() => {
    if (selectedOperatorId === 'all') return todayTasks;
    return todayTasks.filter((t) => t.operatorId === selectedOperatorId);
  }, [todayTasks, selectedOperatorId]);

  const stats = useMemo(() => {
    const totalCount = filteredTodayTasks.length;
    const doneCount = filteredTodayTasks.filter((t) => t.status === 'done').length;
    const pendingCount = totalCount - doneCount;
    const activeDevicesCount =
      selectedOperatorId === 'all'
        ? (data?.devices || []).length
        : (data?.devices || []).filter((d) => d.operatorId === selectedOperatorId).length;
    const allTimeDoneCount = (data?.tasks || []).filter((t) => t.status === 'done').length;
    const scopeLabel =
      selectedOperatorId === 'all'
        ? 'Tüm Ekip'
        : data?.operators?.find((o) => o.id === selectedOperatorId)?.name || 'Operatör';

    return {
      totalCount,
      doneCount,
      pendingCount,
      activeDevicesCount,
      allTimeDoneCount,
      scopeLabel,
    };
  }, [filteredTodayTasks, selectedOperatorId, data]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Veriler yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        selectedDate={selectedDate}
        onChangeDate={setSelectedDate}
        onGeneratePlan={handleGeneratePlan}
        onOpenModal={() => setIsModalOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        syncState={syncState}
        isGenerating={isGenerating}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm animate-fade-in">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.tone === 'warning'
                  ? 'bg-amber-500 text-white border-amber-400'
                  : 'bg-slate-900 dark:bg-slate-800 text-white border-slate-700'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {data ? (
          activeView === 'daily' ? (
            <>
              <ProgressStats {...stats} />
              <OperatorTabs
                operators={data.operators || []}
                selectedOperatorId={selectedOperatorId}
                onSelectOperator={setSelectedOperatorId}
                devices={data.devices || []}
                todayTasks={todayTasks}
              />
              <TaskList
                tasks={filteredTodayTasks}
                onSetTaskStatus={handleSetTaskStatus}
                onGeneratePlan={handleGeneratePlan}
                selectedDate={selectedDate}
              />
            </>
          ) : (
            <LocationHistoryView
              locations={data.locations || []}
              devices={data.devices || []}
              operators={data.operators || []}
              tasks={data.tasks || []}
              onSetTaskStatus={handleSetTaskStatus}
            />
          )
        ) : (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-6 text-center">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              API sunucusuna erişilemiyor. Lütfen terminalde <code className="font-mono-time">npm run dev</code> komutunun çalıştığından emin olun.
            </p>
            <button
              type="button"
              onClick={() => loadData(false)}
              className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
            >
              Tekrar Dene
            </button>
          </div>
        )}
      </main>

      {/* Data Management Modal */}
      {data && (
        <DataModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          data={data}
          onUpdateData={(nextData) => persistData(nextData)}
        />
      )}

      {/* Fixed Collapsible Bottom Operational Quality Checklist */}
      {data && (
        <QualityChecklistDrawer
          items={data.qualityChecklist || []}
          onSaveItems={handleSaveChecklist}
          onEditingChange={setIsEditingChecklist}
        />
      )}
    </div>
  );
}
