'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Search, Save, CheckCircle2, X } from 'lucide-react';
import { getStoredToken } from '@/lib/session';
import type { TranslationEntry } from '@shared/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface LanguageEditorSectionProps {
  entries: TranslationEntry[];
  onSaved: (updated: TranslationEntry[]) => void;
  onMessage: (notice: string, isError?: boolean) => void;
  t: (key: string, fallback: string) => string;
}

export function LanguageEditorSection({
  entries,
  onSaved,
  onMessage,
  t,
}: LanguageEditorSectionProps) {
  const [drafts, setDrafts] = useState<TranslationEntry[]>(entries);
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [savingAll, setSavingAll] = useState(false);

  // Add new static key form
  const [showAddKey, setShowAddKey] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newAr, setNewAr] = useState('');
  const [newHi, setNewHi] = useState('');
  const [addingKey, setAddingKey] = useState(false);

  useEffect(() => {
    setDrafts(entries);
    setDirtyKeys(new Set());
  }, [entries]);

  const handleFieldChange = (key: string, lang: 'en' | 'ar' | 'hi', value: string) => {
    setDrafts((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [lang]: value } : item))
    );
    setDirtyKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    const token = getStoredToken();
    try {
      const res = await fetch(`${API_BASE}/v1/i18n`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ entries: drafts }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not save translations to server.', true);
        return;
      }

      onSaved(json.entries as TranslationEntry[]);
      setDirtyKeys(new Set());
      onMessage('Saved language keys (English, Arabic, Hindi) to server.');
    } catch {
      onMessage('Cannot reach backend server on port 4000.', true);
    } finally {
      setSavingAll(false);
    }
  };

  const handleAddStaticKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingKey(true);
    const token = getStoredToken();
    try {
      const res = await fetch(`${API_BASE}/v1/i18n/keys`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: newKey.trim().toUpperCase().replace(/\s+/g, '_'),
          en: newEn,
          ar: newAr,
          hi: newHi,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not add language key.', true);
        return;
      }
      onSaved(json.entries as TranslationEntry[]);
      setNewKey('');
      setNewEn('');
      setNewAr('');
      setNewHi('');
      setShowAddKey(false);
      onMessage('Added new static language key to server.');
    } catch {
      onMessage('Cannot reach backend server.', true);
    } finally {
      setAddingKey(false);
    }
  };

  const filtered = drafts.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.key.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q) ||
      item.ar.toLowerCase().includes(q) ||
      item.hi.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base text-[#102c4a]">
            {t('LANGUAGE_EDITOR', 'Language Editor')}
          </h2>
          <p className="text-xs text-slate-500">
            Static keys (such as <code className="font-mono text-[#1467e8]">SAVE</code>) stay fixed in
            code while labels update across English, Arabic, and Hindi on the server.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${t('SEARCH', 'Search')} key or word...`}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#1467e8]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAddKey((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#102c4a] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Key</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={savingAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {savingAll
                ? 'Saving...'
                : `${t('SAVE', 'Save')}${dirtyKeys.size > 0 ? ` (${dirtyKeys.size})` : ''}`}
            </span>
          </button>
        </div>
      </div>

      {/* Add Key Form */}
      {showAddKey && (
        <form
          onSubmit={handleAddStaticKey}
          className="bg-white border border-blue-200 rounded-2xl p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#102c4a]">Add New Static Key</h3>
            <button
              type="button"
              onClick={() => setShowAddKey(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <input
              required
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="KEY_NAME (e.g. WELCOME)"
              className="px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs uppercase outline-none focus:border-[#1467e8]"
            />
            <input
              required
              value={newEn}
              onChange={(e) => setNewEn(e.target.value)}
              placeholder="English (e.g. Welcome)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              required
              dir="rtl"
              value={newAr}
              onChange={(e) => setNewAr(e.target.value)}
              placeholder="العربية (مثال: مرحباً)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
            <input
              required
              value={newHi}
              onChange={(e) => setNewHi(e.target.value)}
              placeholder="हिन्दी (जैसे: स्वागत)"
              className="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#1467e8]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddKey(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              {t('CANCEL', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={addingKey}
              className="px-5 py-2 rounded-xl bg-[#061a31] text-white text-xs font-bold cursor-pointer"
            >
              {addingKey ? 'Adding...' : t('SAVE', 'Save')}
            </button>
          </div>
        </form>
      )}

      {/* Editable Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 w-48">Static Key</th>
                <th className="px-5 py-3.5">English (en)</th>
                <th className="px-5 py-3.5">Arabic (ar)</th>
                <th className="px-5 py-3.5">Hindi (hi)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => {
                const isDirty = dirtyKeys.has(row.key);
                return (
                  <tr
                    key={row.key}
                    className={isDirty ? 'bg-amber-50/50' : 'hover:bg-slate-50/60'}
                  >
                    <td className="px-5 py-3 align-middle">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-[#102c4a] font-mono text-xs font-bold">
                        {row.key}
                        {isDirty ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A00]" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-2.5">
                      <input
                        value={row.en}
                        onChange={(e) => handleFieldChange(row.key, 'en', e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm outline-none focus:border-[#1467e8]"
                      />
                    </td>
                    <td className="px-5 py-2.5">
                      <input
                        dir="rtl"
                        value={row.ar}
                        onChange={(e) => handleFieldChange(row.key, 'ar', e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm outline-none focus:border-[#1467e8]"
                      />
                    </td>
                    <td className="px-5 py-2.5">
                      <input
                        value={row.hi}
                        onChange={(e) => handleFieldChange(row.key, 'hi', e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm outline-none focus:border-[#1467e8]"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
