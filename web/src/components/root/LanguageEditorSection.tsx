'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Languages, Search, MoreVertical, ArrowUpDown, Upload, X, Check } from 'lucide-react';
import { API_BASE, apiFetch } from '@/lib/session';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import type { SupportedLanguage, TranslationEntry } from '@shared/types';

interface LanguageEditorSectionProps {
  entries: TranslationEntry[];
  onSaved: (updated: TranslationEntry[]) => void;
  onMessage: (notice: string, isError?: boolean) => void;
  t: (key: string, fallback: string) => string;
}

export function LanguageEditorSection({ entries, onSaved, onMessage, t }: LanguageEditorSectionProps) {
  const [editLang, setEditLang] = useState<SupportedLanguage>('en');
  const [drafts, setDrafts] = useState<TranslationEntry[]>(entries);
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [sortAsc, setSortAsc] = useState(true);
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);

  const [moreOpen, setMoreOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add key modal fields
  const [newKey, setNewKey] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newAr, setNewAr] = useState('');
  const [newHi, setNewHi] = useState('');

  // Upload modal state
  const [uploadFileText, setUploadFileText] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [updateExisting, setUpdateExisting] = useState(true);

  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDrafts(entries);
    setDirtyKeys(new Set());
  }, [entries]);

  useEffect(() => {
    const closeMore = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', closeMore);
    return () => document.removeEventListener('mousedown', closeMore);
  }, []);

  const handleValueChange = (key: string, value: string) => {
    setDrafts((prev) => prev.map((row) => (row.key === key ? { ...row, [editLang]: value } : row)));
    setDirtyKeys((prev) => new Set(prev).add(key));
  };

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiFetch(`${API_BASE}/v1/i18n`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ entries: drafts }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not save translations.', true);
        return;
      }
      onSaved(json.entries as TranslationEntry[]);
      setDirtyKeys(new Set());
      setEditingKey(null);
      onMessage(`Saved ${editLang.toUpperCase()} translations to server.`);
    } catch {
      onMessage('Cannot reach backend server on port 4000.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch(`${API_BASE}/v1/i18n/keys`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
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
        onMessage(json.error || 'Failed to add key.', true);
        return;
      }
      onSaved(json.entries as TranslationEntry[]);
      setNewKey('');
      setNewEn('');
      setNewAr('');
      setNewHi('');
      setShowAddModal(false);
      onMessage('Static key added and saved to server.');
    } catch {
      onMessage('Backend unreachable.', true);
    }
  };

  const handleRemoveSelected = async () => {
    if (selectedKeys.size === 0) {
      onMessage('Select at least one key checkbox to remove.', true);
      return;
    }
    try {
      const res = await apiFetch(`${API_BASE}/v1/i18n/keys`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ keys: Array.from(selectedKeys) }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not remove keys.', true);
        return;
      }
      onSaved(json.entries as TranslationEntry[]);
      setSelectedKeys(new Set());
      onMessage('Removed selected key(s).');
    } catch {
      onMessage('Backend unreachable.', true);
    }
  };

  const handleSync = async () => {
    setMoreOpen(false);
    try {
      const res = await apiFetch(`${API_BASE}/v1/i18n`);
      if (res.ok) {
        const json = await res.json();
        onSaved(json.entries || []);
        onMessage('Synced latest keys from server.');
      }
    } catch {
      onMessage('Unable to sync with server.', true);
    }
  };

  const downloadCsv = (rows: TranslationEntry[], fileName: string) => {
    const header = 'key,en,ar,hi';
    const lines = rows.map(
      (r) =>
        `"${r.key}","${(r.en || '').replace(/"/g, '""')}","${(r.ar || '').replace(/"/g, '""')}","${(
          r.hi || ''
        ).replace(/"/g, '""')}"`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadSubmit = async () => {
    if (!uploadFileText.trim()) {
      onMessage('Choose a CSV or JSON file first.', true);
      return;
    }

    let parsedEntries: TranslationEntry[] = [];
    try {
      if (uploadFileName.endsWith('.json')) {
        parsedEntries = JSON.parse(uploadFileText);
      } else {
        const lines = uploadFileText.trim().split(/\r?\n/).slice(1);
        parsedEntries = lines
          .map((line) => line.split(',').map((c) => c.trim().replace(/^"|"$/g, '')))
          .filter((cols) => cols[0])
          .map((cols) => ({
            key: cols[0],
            en: cols[1] || '',
            ar: cols[2] || '',
            hi: cols[3] || '',
          }));
      }
    } catch {
      onMessage('Invalid CSV/JSON format.', true);
      return;
    }

    if (parsedEntries.length === 0) {
      onMessage('No valid rows found in file.', true);
      return;
    }

    try {
      const res = await apiFetch(`${API_BASE}/v1/i18n`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ entries: parsedEntries, updateExisting }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Upload failed.', true);
        return;
      }
      onSaved(json.entries as TranslationEntry[]);
      setShowUploadModal(false);
      setUploadFileText('');
      setUploadFileName('');
      onMessage(`Imported ${parsedEntries.length} language key(s).`);
    } catch {
      onMessage('Unable to upload to server.', true);
    }
  };

  // Filter + sort + paginate cleanly
  const filtered = drafts
    .filter((row) => {
      const q = debouncedSearch.trim().toLowerCase();
      if (!q) return true;
      return row.key.toLowerCase().includes(q) || row[editLang].toLowerCase().includes(q);
    })
    .sort((a, b) => (sortAsc ? a.key.localeCompare(b.key) : b.key.localeCompare(a.key)));

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  return (
    <>
      <div className="portal-table language-table bg-surface border border-line rounded-xl shadow-xs overflow-hidden flex-1 flex flex-col min-w-0 w-full">
        {/* Top Action Header Bar (matching Reference Screenshot 3 & 4) */}
        <div className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-canvas/70 shrink-0">
          <h2 className="record-heading font-display font-bold text-base text-ink">
            <Languages size={19} />
            {t('LANGUAGE_EDITOR', 'Language Editor')}
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            {/* Language Dropdown */}
            <select
              aria-label="Select editing language"
              value={editLang}
              onChange={(e) => setEditLang(e.target.value as SupportedLanguage)}
              className="px-3 py-1.5 rounded-lg border border-line bg-surface text-ink outline-none focus:border-primary cursor-pointer"
            >
              <option value="en">ENGLISH</option>
              <option value="ar">ARABIC (العربية)</option>
              <option value="hi">HINDI (हिन्दी)</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-3 py-1.5 rounded-lg text-ink hover:bg-slate-200/70 uppercase cursor-pointer"
            >
              {t('ADD', 'ADD')}
            </button>

            <button
              type="button"
              onClick={() => {
                const firstSelected = Array.from(selectedKeys)[0];
                if (firstSelected) {
                  setEditingKey(firstSelected);
                } else if (pageRows[0]) {
                  setEditingKey(pageRows[0].key);
                }
              }}
              className="px-3 py-1.5 rounded-lg text-ink hover:bg-slate-200/70 uppercase cursor-pointer"
            >
              {t('EDIT', 'EDIT')}
            </button>

            <button
              type="button"
              onClick={handleRemoveSelected}
              className="px-3 py-1.5 rounded-lg text-ink hover:bg-rose-50 hover:text-rose-700 uppercase cursor-pointer"
            >
              {t('REMOVE', 'REMOVE')}
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-lg bg-primary hover:brightness-95 text-on-primary uppercase shadow-xs cursor-pointer"
            >
              {saving
                ? '...'
                : `${t('SAVE', 'SAVE')}${dirtyKeys.size > 0 ? ` (${dirtyKeys.size})` : ''}`}
            </button>

            {/* 3-Dots Overflow Menu (SYNC / DOWNLOAD / UPLOAD) */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                aria-label="More actions"
                onClick={() => setMoreOpen((o) => !o)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-ink cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {moreOpen && (
                <div
                  style={{ zIndex: 70 }}
                  className="absolute right-0 mt-1.5 w-48 rounded-xl bg-surface border border-line shadow-xl py-1 text-xs font-bold text-primary"
                >
                  <button
                    type="button"
                    onClick={handleSync}
                    className="w-full text-start px-4 py-2.5 hover:bg-canvas cursor-pointer"
                  >
                    SYNC LANGUAGES
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      downloadCsv(drafts, 'garunyaan-languages.csv');
                    }}
                    className="w-full text-start px-4 py-2.5 hover:bg-canvas cursor-pointer"
                  >
                    DOWNLOAD
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      setShowUploadModal(true);
                    }}
                    className="w-full text-start px-4 py-2.5 hover:bg-canvas cursor-pointer"
                  >
                    UPLOAD
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Records + Search Strip */}
        <div className="px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-subtle">
            <span>Records</span>
            <select
              aria-label="Records per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded border border-line bg-surface font-semibold text-ink"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center rounded-lg border border-line overflow-hidden bg-surface focus-within:border-primary">
            <input
              aria-label="Search translations"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={`${t('SEARCH', 'Search')}...`}
              className="px-3 py-1.5 text-xs text-ink outline-none w-48 sm:w-64"
            />
            <span className="px-2.5 py-1.5 bg-primary text-on-primary flex items-center justify-center">
              <Search className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Concise Data Table stretches full viewport height */}
        <div className="table-scroll flex-1 overflow-auto">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 bg-elevated border-b border-line text-xs font-bold text-ink">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={pageRows.length > 0 && pageRows.every((r) => selectedKeys.has(r.key))}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedKeys(new Set(pageRows.map((r) => r.key)));
                      } else {
                        setSelectedKeys(new Set());
                      }
                    }}
                  />
                </th>
                <th className="px-4 py-3 w-56">
                  <button
                    type="button"
                    onClick={() => setSortAsc((s) => !s)}
                    className="inline-flex items-center gap-1.5 font-bold cursor-pointer"
                  >
                    <span>Short Key</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-subtle" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  Language ({editLang === 'en' ? 'English' : editLang === 'ar' ? 'Arabic' : 'Hindi'})
                </th>
                <th className="px-4 py-3 w-28 text-center">Edits</th>
                <th className="px-4 py-3 w-36">Updated By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-subtle">
                    No static keys match your search.
                  </td>
                </tr>
              )}
              {pageRows.map((row) => {
                const isDirty = dirtyKeys.has(row.key);
                const isEditing = editingKey === row.key;
                return (
                  <tr key={row.key} aria-selected={selectedKeys.has(row.key)} data-dirty={isDirty}>
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedKeys.has(row.key)}
                        onChange={() => toggleSelect(row.key)}
                      />
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-ink">{row.key}</td>
                    <td className="px-4 py-2 cursor-text" onClick={() => setEditingKey(row.key)}>
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            autoFocus
                            dir={editLang === 'ar' ? 'rtl' : 'ltr'}
                            value={row[editLang]}
                            onChange={(e) => handleValueChange(row.key, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') setEditingKey(null);
                            }}
                            className="w-full max-w-md px-2.5 py-1 rounded border border-primary bg-surface text-xs sm:text-sm outline-none"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingKey(null);
                            }}
                            className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span dir={editLang === 'ar' ? 'rtl' : 'ltr'} className="block text-ink">
                          {row[editLang] || <span className="text-subtle italic">Empty</span>}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center gy-ui-num text-xs text-subtle">
                      {row.editCount || 0}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-subtle">{row.updatedBy || 'system'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination Footer */}
        <div className="mt-auto px-4 py-2.5 border-t border-line bg-canvas/70 flex flex-wrap items-center justify-between gap-3 text-xs text-subtle shrink-0">
          <div>
            Showing ({filtered.length === 0 ? 0 : startIdx + 1} -{' '}
            {Math.min(startIdx + pageSize, filtered.length)}) / {filtered.length}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="px-2 py-1 rounded border border-line bg-surface disabled:opacity-40 cursor-pointer"
            >
              «
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="px-2 py-1 rounded border border-line bg-surface disabled:opacity-40 cursor-pointer"
            >
              ‹
            </button>
            {Array.from(
              { length: Math.min(5, totalPages) },
              (_, i) => i + Math.max(1, Math.min(safePage - 2, totalPages - 4))
            ).map((pNum) => (
              <button
                key={pNum}
                aria-current={safePage === pNum ? 'page' : undefined}
                type="button"
                onClick={() => setPage(pNum)}
                className={`px-2.5 py-1 rounded border cursor-pointer ${
                  pNum === safePage
                    ? 'bg-primary text-on-primary border-primary font-bold'
                    : 'bg-surface border-line'
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2 py-1 rounded border border-line bg-surface disabled:opacity-40 cursor-pointer"
            >
              ›
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-2 py-1 rounded border border-line bg-surface disabled:opacity-40 cursor-pointer"
            >
              »
            </button>
          </div>
        </div>
      </div>
      {/* Add Static Key Modal */}
      {showAddModal && (
        <div
          style={{ zIndex: 9999 }}
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAddKey}
            className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-ink">Add Language Key</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-subtle hover:text-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <input
                required
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="Short Key (e.g. WELCOME_MSG)"
                className="w-full px-3 py-2 rounded-lg border border-line font-mono text-xs uppercase outline-none focus:border-primary"
              />
              <input
                required
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder="English value"
                className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
              />
              <input
                required
                dir="rtl"
                value={newAr}
                onChange={(e) => setNewAr(e.target.value)}
                placeholder="Arabic value (العربية)"
                className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
              />
              <input
                required
                value={newHi}
                onChange={(e) => setNewHi(e.target.value)}
                placeholder="Hindi value (हिन्दी)"
                className="w-full px-3 py-2 rounded-lg border border-line outline-none focus:border-primary"
              />
            </div>
            <div className="px-5 py-3 border-t border-line flex justify-end gap-2 bg-canvas">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-1.5 rounded-lg border border-line text-xs font-bold text-subtle cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold cursor-pointer"
              >
                SAVE
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Languages Modal (Matching Reference Screenshot 5) */}
      {showUploadModal && (
        <div
          style={{ zIndex: 9999 }}
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-ink">Upload Languages</h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-subtle hover:text-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <div className="p-3 rounded-xl bg-tint/80 text-xs text-subtle leading-relaxed">
                Select a CSV or JSON file containing Short Key, English, Arabic, and Hindi values.
              </div>

              <label className="mx-auto w-28 h-28 rounded-full bg-elevated hover:bg-tint border-2 border-dashed border-line flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors">
                <Upload className="w-7 h-7 text-emerald-600" />
                <span className="text-xs font-semibold text-subtle px-2 truncate max-w-[100px]">
                  {uploadFileName || 'Choose File'}
                </span>
                <input
                  type="file"
                  accept=".csv,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadFileName(file.name);
                    file
                      .text()
                      .then(setUploadFileText)
                      .catch(() => {});
                  }}
                />
              </label>

              <div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      [{ key: 'WELCOME', en: 'Welcome', ar: 'مرحبا', hi: 'स्वागत है' }],
                      'garunyaan-language-template.csv'
                    )
                  }
                  className="text-xs font-bold text-primary hover:underline uppercase cursor-pointer"
                >
                  Download File Format
                </button>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-line flex items-center justify-between bg-canvas text-xs font-bold">
              <label className="inline-flex items-center gap-2 text-subtle font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateExisting}
                  onChange={(e) => setUpdateExisting(e.target.checked)}
                />
                <span>Update Existing</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUploadSubmit}
                  className="px-4 py-1.5 rounded-lg bg-primary text-on-primary uppercase cursor-pointer"
                >
                  UPLOAD
                </button>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-1.5 rounded-lg border border-line text-subtle uppercase cursor-pointer"
                >
                  CANCEL
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
