import React, { useState } from 'react';
import {
  ShieldCheck,
  ChevronUp,
  ChevronDown,
  Pencil,
  Plus,
  Trash2,
  Check,
  X,
} from 'lucide-react';

export default function QualityChecklistDrawer({
  items,
  onSaveItems,
  onEditingChange,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftItems, setDraftItems] = useState([]);
  const [newItemText, setNewItemText] = useState('');

  const startEditing = () => {
    setDraftItems(items.map((item) => ({ ...item })));
    setIsEditing(true);
    setIsOpen(true);
    onEditingChange?.(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setNewItemText('');
    onEditingChange?.(false);
  };

  const handleSave = () => {
    const cleaned = draftItems
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text.length > 0);
    onSaveItems(cleaned);
    setIsEditing(false);
    setNewItemText('');
    onEditingChange?.(false);
  };

  const handleAddDraftItem = (e) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    setDraftItems((prev) => [
      ...prev,
      {
        id: `qc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        text: trimmed,
      },
    ]);
    setNewItemText('');
  };

  const handleUpdateDraftText = (id, text) => {
    setDraftItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text } : item))
    );
  };

  const handleDeleteDraftItem = (id) => {
    setDraftItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_-8px_30px_rgba(15,23,42,0.08)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Toggle Header Bar */}
        <div className="flex items-center justify-between py-3 gap-3">
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  Operasyonel Kalite ve Doğrulama Kontrol Listesi
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono-time font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                  {items.length} madde
                </span>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {isOpen && !isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Düzenle
              </button>
            )}

            {isEditing && (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Kaydet
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  İptal
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={isOpen ? 'Paneli kapat' : 'Paneli aç'}
            >
              {isOpen ? (
                <ChevronDown className="w-5 h-5" />
              ) : (
                <ChevronUp className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Content */}
        {isOpen && (
          <div className="pb-4 pt-1 border-t border-slate-100 dark:border-slate-800/80 max-h-64 overflow-y-auto">
            {!isEditing ? (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
                {items.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold font-mono-time flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{item.text}</span>
                  </li>
                ))}
                {items.length === 0 && (
                  <li className="text-xs text-slate-500 py-2">
                    Henüz rehber maddesi eklenmemiş. &quot;Düzenle&quot; butonuyla madde ekleyebilirsiniz.
                  </li>
                )}
              </ul>
            ) : (
              <div className="space-y-2.5 pt-2">
                {draftItems.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className="w-6 text-center text-xs font-mono-time text-slate-400 shrink-0">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => handleUpdateDraftText(item.id, e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteDraftItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                <form onSubmit={handleAddDraftItem} className="flex items-center gap-2 pt-1">
                  <span className="w-6 text-center text-xs text-indigo-500 font-bold shrink-0">
                    +
                  </span>
                  <input
                    type="text"
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    placeholder="Yeni kontrol listesi maddesi ekle..."
                    className="flex-1 px-3 py-1.5 rounded-lg text-xs sm:text-sm bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ekle
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
