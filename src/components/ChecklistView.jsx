import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react';

export default function ChecklistView({ items, onSaveItems, onEditingChange }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState([]);
  const [newText, setNewText] = useState('');

  const startEdit = () => {
    setDraft(items.map((i) => ({ ...i })));
    setIsEditing(true);
    onEditingChange?.(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setNewText('');
    onEditingChange?.(false);
  };

  const handleSave = () => {
    const cleaned = draft
      .map((i) => ({ ...i, text: i.text.trim() }))
      .filter((i) => i.text.length > 0);
    onSaveItems(cleaned);
    setIsEditing(false);
    setNewText('');
    onEditingChange?.(false);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    setDraft((prev) => [
      ...prev,
      { id: `qc-${Date.now().toString(36)}`, text: trimmed },
    ]);
    setNewText('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-white">
            Operasyonel Kalite Kontrol Listesi
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Görev yaparken dikkat edilmesi gereken kurallar.
          </p>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={startEdit}
            className="h-9 px-3 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            Düzenle
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-3 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Kaydet
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="h-9 px-2.5 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              İptal
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181e] p-4">
        {!isEditing ? (
          <ol className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {items.map((item, idx) => (
              <li
                key={item.id}
                className="py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-sm text-neutral-800 dark:text-neutral-200"
              >
                <span className="font-mono-num text-xs font-semibold text-neutral-400 mt-0.5 w-5 shrink-0">
                  {idx + 1}.
                </span>
                <span className="leading-relaxed">{item.text}</span>
              </li>
            ))}
            {items.length === 0 && (
              <li className="text-sm text-neutral-400 py-4 text-center">
                Henüz madde eklenmedi.
              </li>
            )}
          </ol>
        ) : (
          <div className="space-y-2.5">
            {draft.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-2">
                <span className="font-mono-num text-xs text-neutral-400 w-5 text-center shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev.map((x) =>
                        x.id === item.id ? { ...x, text: e.target.value } : x
                      )
                    )
                  }
                  className="flex-1 h-10 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-400"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => prev.filter((x) => x.id !== item.id))
                  }
                  className="p-2 rounded-lg text-neutral-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <form onSubmit={handleAdd} className="flex items-center gap-2 pt-2">
              <span className="w-5 text-center text-sm text-neutral-400 shrink-0">+</span>
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Yeni kural maddesi ekle..."
                className="flex-1 h-10 px-3 rounded-lg text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-500"
              />
              <button
                type="submit"
                className="h-10 px-3 rounded-lg text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Ekle
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
