import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Smartphone,
  Mail,
  MapPin,
} from 'lucide-react';

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function DataModal({ isOpen, onClose, data, onUpdateData }) {
  const [activeTab, setActiveTab] = useState('devices'); // devices | accounts | locations

  // Device form
  const [deviceName, setDeviceName] = useState('');
  const [deviceOperatorId, setDeviceOperatorId] = useState(
    data.operators?.[0]?.id || 'op-emirhan'
  );

  // Account form
  const [accountEmail, setAccountEmail] = useState('');

  // Location form
  const [locationName, setLocationName] = useState('');
  const [locationNote, setLocationNote] = useState('');

  if (!isOpen) return null;

  const operatorMap = new Map((data.operators || []).map((o) => [o.id, o.name]));

  const handleAddDevice = (e) => {
    e.preventDefault();
    const trimmed = deviceName.trim();
    if (!trimmed) return;
    const newDevice = {
      id: makeId('dev'),
      name: trimmed,
      operatorId: deviceOperatorId || data.operators?.[0]?.id || 'op-emirhan',
    };
    onUpdateData({
      ...data,
      devices: [...(data.devices || []), newDevice],
    });
    setDeviceName('');
  };

  const handleDeleteDevice = (id) => {
    onUpdateData({
      ...data,
      devices: (data.devices || []).filter((d) => d.id !== id),
    });
  };

  const handleAddAccount = (e) => {
    e.preventDefault();
    const trimmed = accountEmail.trim();
    if (!trimmed) return;
    // Allow pasting multiple emails separated by comma or newline
    const parts = trimmed
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const existingEmails = new Set(
      (data.accounts || []).map((a) => a.email.toLowerCase())
    );
    const additions = [];
    for (const email of parts) {
      if (!existingEmails.has(email.toLowerCase())) {
        additions.push({ id: makeId('acc'), email });
        existingEmails.add(email.toLowerCase());
      }
    }
    if (additions.length > 0) {
      onUpdateData({
        ...data,
        accounts: [...(data.accounts || []), ...additions],
      });
    }
    setAccountEmail('');
  };

  const handleDeleteAccount = (id) => {
    onUpdateData({
      ...data,
      accounts: (data.accounts || []).filter((a) => a.id !== id),
    });
  };

  const handleAddLocation = (e) => {
    e.preventDefault();
    const trimmed = locationName.trim();
    if (!trimmed) return;
    const newLoc = {
      id: makeId('loc'),
      name: trimmed,
      note: locationNote.trim(),
    };
    onUpdateData({
      ...data,
      locations: [...(data.locations || []), newLoc],
    });
    setLocationName('');
    setLocationNote('');
  };

  const handleDeleteLocation = (id) => {
    onUpdateData({
      ...data,
      locations: (data.locations || []).filter((l) => l.id !== id),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Ayarlar &amp; Veri Yönetimi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Yapılan her ekleme ve silme işlemi anında <code className="font-mono-time">tasks.json</code> dosyasına kaydedilir.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/80 flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('devices')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
              activeTab === 'devices'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Cihazlar ({(data.devices || []).length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('accounts')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
              activeTab === 'accounts'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <Mail className="w-4 h-4" />
            Hesaplar ({(data.accounts || []).length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('locations')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
              activeTab === 'locations'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Hedef Lokasyonlar ({(data.locations || []).length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* DEVICES TAB */}
          {activeTab === 'devices' && (
            <>
              <form
                onSubmit={handleAddDevice}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="Örn: iPhone 15 Pro (E4)"
                  className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <select
                  value={deviceOperatorId}
                  onChange={(e) => setDeviceOperatorId(e.target.value)}
                  className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  {(data.operators || []).map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {(data.devices || []).length === 0 ? (
                  <p className="p-4 text-sm text-slate-500 text-center">
                    Henüz kayıtlı cihaz yok.
                  </p>
                ) : (
                  (data.devices || []).map((dev) => (
                    <div
                      key={dev.id}
                      className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Smartphone className="w-4 h-4 text-indigo-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {dev.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            Operatör: {operatorMap.get(dev.operatorId) || 'Bilinmiyor'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDevice(dev.id)}
                        title="Cihazı sil"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* ACCOUNTS TAB */}
          {activeTab === 'accounts' && (
            <>
              <form
                onSubmit={handleAddAccount}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  placeholder="E-posta adresi (virgülle toplu da ekleyebilirsiniz)"
                  className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {(data.accounts || []).length === 0 ? (
                  <p className="p-4 text-sm text-slate-500 text-center">
                    Henüz kayıtlı e-posta hesabı yok.
                  </p>
                ) : (
                  (data.accounts || []).map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Mail className="w-4 h-4 text-sky-500 shrink-0" />
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                          {acc.email}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(acc.id)}
                        title="Hesabı sil"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* LOCATIONS TAB */}
          {activeTab === 'locations' && (
            <>
              <form
                onSubmit={handleAddLocation}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Lokasyon / İşletme Adı"
                  className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <input
                  type="text"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder="Bölge / Not (opsiyonel)"
                  className="sm:w-44 px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                {(data.locations || []).length === 0 ? (
                  <p className="p-4 text-sm text-slate-500 text-center">
                    Henüz kayıtlı hedef lokasyon yok.
                  </p>
                ) : (
                  (data.locations || []).map((loc) => (
                    <div
                      key={loc.id}
                      className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {loc.name}
                          </div>
                          {loc.note && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {loc.note}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLocation(loc.id)}
                        title="Lokasyonu sil"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}
