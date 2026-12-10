import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Smartphone,
  Mail,
  MapPin,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Check,
  X,
} from 'lucide-react';

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function ManageDataView({ data, onUpdateData }) {
  const [section, setSection] = useState('devices'); // devices | locations
  const [ownerFilter, setOwnerFilter] = useState('all');

  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceOwnerId, setNewDeviceOwnerId] = useState(
    data.operators?.[0]?.id || 'op-sezer'
  );

  const [emailInputs, setEmailInputs] = useState({});
  const [collapsedDevices, setCollapsedDevices] = useState({});

  const [newLocName, setNewLocName] = useState('');
  const [newLocNote, setNewLocNote] = useState('');
  const [newLocUrl, setNewLocUrl] = useState('');
  const [editingLocId, setEditingLocId] = useState(null);
  const [editingLocUrl, setEditingLocUrl] = useState('');

  const operators = data.operators || [];
  const devices = data.devices || [];
  const accounts = data.accounts || [];
  const locations = data.locations || [];
  const tasks = data.tasks || [];

  const operatorMap = new Map(operators.map((o) => [o.id, o.name]));

  const emailDoneCountMap = new Map();
  for (const t of tasks) {
    if (t.status === 'done') {
      const key = String(t.accountEmail || '').toLowerCase();
      emailDoneCountMap.set(key, (emailDoneCountMap.get(key) || 0) + 1);
    }
  }

  const handleAddDevice = (e) => {
    e.preventDefault();
    const name = newDeviceName.trim();
    if (!name) return;
    const nextDevice = {
      id: makeId('dev'),
      name,
      operatorId: newDeviceOwnerId || operators[0]?.id,
    };
    onUpdateData(
      { ...data, devices: [...devices, nextDevice] },
      `${name} cihazı eklendi.`
    );
    setNewDeviceName('');
  };

  const handleDeleteDevice = (dev) => {
    const linkedAccounts = accounts.filter((a) => a.deviceId === dev.id);
    const msg =
      linkedAccounts.length > 0
        ? `"${dev.name}" cihazı ve bağlı ${linkedAccounts.length} mail silinsin mi? (Geçmiş yorum kayıtları korunur.)`
        : `"${dev.name}" cihazı silinsin mi?`;
    if (!window.confirm(msg)) return;

    onUpdateData(
      {
        ...data,
        devices: devices.filter((d) => d.id !== dev.id),
        accounts: accounts.filter((a) => a.deviceId !== dev.id),
      },
      `${dev.name} silindi.`
    );
  };

  const handleAddEmailsToDevice = (e, deviceId) => {
    e.preventDefault();
    const raw = (emailInputs[deviceId] || '').trim();
    if (!raw) return;

    const parts = raw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const existing = new Set(accounts.map((a) => a.email.toLowerCase()));
    const additions = [];
    for (const email of parts) {
      if (!existing.has(email.toLowerCase())) {
        additions.push({ id: makeId('acc'), email, deviceId });
        existing.add(email.toLowerCase());
      }
    }

    if (additions.length === 0) {
      setEmailInputs((prev) => ({ ...prev, [deviceId]: '' }));
      return;
    }

    onUpdateData(
      { ...data, accounts: [...accounts, ...additions] },
      `${additions.length} mail cihaza eklendi.`
    );
    setEmailInputs((prev) => ({ ...prev, [deviceId]: '' }));
  };

  const handleDeleteAccount = (accId) => {
    onUpdateData(
      { ...data, accounts: accounts.filter((a) => a.id !== accId) },
      'Mail silindi.'
    );
  };

  const handleAddLocation = (e) => {
    e.preventDefault();
    const name = newLocName.trim();
    if (!name) return;
    const nextLoc = {
      id: makeId('loc'),
      name,
      note: newLocNote.trim(),
      reviewUrl: newLocUrl.trim(),
    };
    onUpdateData(
      { ...data, locations: [...locations, nextLoc] },
      `${name} eklendi. Bugün sekmesinden planına ekleyebilirsiniz.`
    );
    setNewLocName('');
    setNewLocNote('');
    setNewLocUrl('');
  };

  const handleSaveLocUrl = (locId) => {
    const nextLocations = locations.map((l) =>
      l.id === locId ? { ...l, reviewUrl: editingLocUrl.trim() } : l
    );
    onUpdateData({ ...data, locations: nextLocations }, 'Yorum linki güncellendi.');
    setEditingLocId(null);
    setEditingLocUrl('');
  };

  const handleDeleteLocation = (loc) => {
    if (!window.confirm(`"${loc.name}" işletmesi silinsin mi?`)) return;
    onUpdateData(
      { ...data, locations: locations.filter((l) => l.id !== loc.id) },
      `${loc.name} silindi.`
    );
  };

  const visibleDevices =
    ownerFilter === 'all'
      ? devices
      : devices.filter((d) => d.operatorId === ownerFilter);

  return (
    <div className="space-y-4">
      {/* Sub-Section Switch */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-200/70 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => setSection('devices')}
          className={`h-10 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            section === 'devices'
              ? 'bg-white dark:bg-[#1d2129] text-neutral-900 dark:text-white shadow-2xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          Cihaz &amp; Mailler ({devices.length}/{accounts.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('locations')}
          className={`h-10 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            section === 'locations'
              ? 'bg-white dark:bg-[#1d2129] text-neutral-900 dark:text-white shadow-2xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          İşletmeler ({locations.length})
        </button>
      </div>

      {/* DEVICES & LINKED EMAILS */}
      {section === 'devices' && (
        <div className="space-y-4">
          {/* Add New Device Card */}
          <form
            onSubmit={handleAddDevice}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Yeni Cihaz Ekle
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newDeviceName}
                onChange={(e) => setNewDeviceName(e.target.value)}
                placeholder="Telefon adı (örn: iPhone 15, Xiaomi...)"
                className="w-full sm:flex-1 h-11 px-3.5 rounded-lg text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
              />
              <div className="flex gap-2.5">
                <select
                  value={newDeviceOwnerId}
                  onChange={(e) => setNewDeviceOwnerId(e.target.value)}
                  className="flex-1 sm:w-36 h-11 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-11 px-5 rounded-lg text-sm font-semibold bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>
              </div>
            </div>
          </form>

          {/* Filter by Sezer / Emirhan */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOwnerFilter('all')}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium border cursor-pointer ${
                ownerFilter === 'all'
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white'
                  : 'bg-white dark:bg-[#15181e] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800'
              }`}
            >
              Tümü ({devices.length})
            </button>
            {operators.map((op) => {
              const count = devices.filter((d) => d.operatorId === op.id).length;
              const active = ownerFilter === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setOwnerFilter(op.id)}
                  className={`h-9 px-3.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    active
                      ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white'
                      : 'bg-white dark:bg-[#15181e] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {op.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Device Cards with Nested Emails */}
          <div className="space-y-3">
            {visibleDevices.map((dev) => {
              const devAccounts = accounts.filter((a) => a.deviceId === dev.id);
              const isCollapsed = !!collapsedDevices[dev.id];

              return (
                <div
                  key={dev.id}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] overflow-hidden"
                >
                  {/* Device Header */}
                  <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800/80">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedDevices((prev) => ({
                          ...prev,
                          [dev.id]: !prev[dev.id],
                        }))
                      }
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <Smartphone className="w-4 h-4 text-neutral-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                          {dev.name}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {operatorMap.get(dev.operatorId)} • {devAccounts.length} mail
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedDevices((prev) => ({
                            ...prev,
                            [dev.id]: !prev[dev.id],
                          }))
                        }
                        className="p-2 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                        aria-label="Aç/Kapat"
                      >
                        {isCollapsed ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronUp className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDevice(dev)}
                        title="Cihazı sil"
                        className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Device Emails + Inline Add */}
                  {!isCollapsed && (
                    <div className="p-4 space-y-3">
                      {devAccounts.length === 0 ? (
                        <p className="text-xs text-neutral-400 py-1">
                          Bu cihazda henüz mail yok. Aşağıdan ekleyebilirsiniz.
                        </p>
                      ) : (
                        <div className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                          {devAccounts.map((acc) => {
                            const doneCnt =
                              emailDoneCountMap.get(acc.email.toLowerCase()) || 0;
                            return (
                              <div
                                key={acc.id}
                                className="py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                  <span className="text-neutral-800 dark:text-neutral-200 truncate">
                                    {acc.email}
                                  </span>
                                  {(acc.excludedLocationIds?.length > 0 ||
                                    acc.email.toLowerCase() === 'gebzecekicitr@gmail.com') && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-medium shrink-0">
                                      Gebze hariç
                                    </span>
                                  )}
                                  {doneCnt > 0 && (
                                    <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 shrink-0">
                                      {doneCnt} yorum
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAccount(acc.id)}
                                  title="Maili sil"
                                  className="p-1.5 rounded-md text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Add Email to this specific device */}
                      <form
                        onSubmit={(e) => handleAddEmailsToDevice(e, dev.id)}
                        className="flex gap-2 pt-2.5 border-t border-neutral-100 dark:border-neutral-800/70"
                      >
                        <input
                          type="text"
                          value={emailInputs[dev.id] || ''}
                          onChange={(e) =>
                            setEmailInputs((prev) => ({
                              ...prev,
                              [dev.id]: e.target.value,
                            }))
                          }
                          placeholder="Bu cihaza mail ekle (virgülle çoklu da olur)..."
                          className="flex-1 min-w-0 h-10 px-3 rounded-lg text-xs sm:text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400"
                        />
                        <button
                          type="submit"
                          className="h-10 px-3.5 rounded-lg text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Ekle
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LOCATIONS SECTION */}
      {section === 'locations' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddLocation}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Yeni İşletme (Lokasyon) Ekle
            </div>
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={newLocName}
                  onChange={(e) => setNewLocName(e.target.value)}
                  placeholder="İşletme adı (örn: Tuzla Çekici)"
                  className="w-full sm:flex-1 h-11 px-3.5 rounded-lg text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
                <input
                  type="text"
                  value={newLocNote}
                  onChange={(e) => setNewLocNote(e.target.value)}
                  placeholder="Not (opsiyonel)"
                  className="w-full sm:w-48 h-11 px-3.5 rounded-lg text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={newLocUrl}
                  onChange={(e) => setNewLocUrl(e.target.value)}
                  placeholder="Google Yorum / Harita linki (https://...)"
                  className="w-full sm:flex-1 h-11 px-3.5 rounded-lg text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto h-11 px-5 rounded-lg text-sm font-semibold bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] divide-y divide-neutral-100 dark:divide-neutral-800">
            {locations.length === 0 ? (
              <p className="p-6 text-center text-sm text-neutral-500">
                Henüz işletme eklenmedi.
              </p>
            ) : (
              locations.map((loc) => {
                const isEditingUrl = editingLocId === loc.id;
                return (
                  <div key={loc.id} className="px-4 py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                          {loc.name}
                        </div>
                        {loc.note && (
                          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {loc.note}
                          </div>
                        )}
                        {!isEditingUrl && loc.reviewUrl && (
                          <a
                            href={loc.reviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white mt-0.5 truncate max-w-full"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{loc.reviewUrl}</span>
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLocId(loc.id);
                            setEditingLocUrl(loc.reviewUrl || '');
                          }}
                          title="Yorum linkini düzenle"
                          className="p-2 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLocation(loc)}
                          title="İşletmeyi sil"
                          className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isEditingUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="url"
                          value={editingLocUrl}
                          onChange={(e) => setEditingLocUrl(e.target.value)}
                          placeholder="https://g.page/..."
                          className="flex-1 min-w-0 h-10 px-3 rounded-lg text-xs sm:text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveLocUrl(loc.id)}
                          className="h-10 px-3 rounded-lg text-xs font-semibold bg-emerald-600 text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Kaydet
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingLocId(null)}
                          className="h-10 px-2.5 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
