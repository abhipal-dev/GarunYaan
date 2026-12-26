'use client';

import React, { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Pencil, Trash2, Upload, X, Check } from 'lucide-react';
import { ICON_CATEGORIES } from '@shared/icons';
import type { IconCategory, LicensedVehicle, ManagedIcon } from '@shared/types';
import { API_BASE, apiFetch } from '@/lib/session';
import { notifyIconsChanged, useIconLibrary } from '@/lib/iconLibrary';
import { DataTable } from '@/components/ui/DataTable';
import { CommonTrackersTable } from '@/components/CommonTrackersTable';
import { confirmChange } from '@/components/ui/RecordDrawer';

export function ManagedIconGlyph({
  icon,
  size = 24,
  className = '',
}: {
  icon: ManagedIcon;
  size?: number;
  className?: string;
}) {
  if (icon.imageUrl) {
    return (
      <img
        src={icon.imageUrl}
        alt={icon.name}
        width={size}
        height={size}
        className={`object-contain rounded ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={icon.svgPath || ''} />
    </svg>
  );
}

interface IconManagerSectionProps {
  vehicles?: LicensedVehicle[];
  onRefreshVehicles?: () => Promise<void>;
  onMessage?: (text: string, isError?: boolean) => void;
}

export function IconManagerSection({
  vehicles = [],
  onRefreshVehicles,
  onMessage,
}: IconManagerSectionProps) {
  const { icons, refresh } = useIconLibrary();
  const [category, setCategory] = useState<'all' | IconCategory>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editingIcon, setEditingIcon] = useState<ManagedIcon | null>(null);

  // Add form state
  const [name, setName] = useState('');
  const [newCategory, setNewCategory] = useState<IconCategory>('tracker');
  const [color, setColor] = useState('#2563eb');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [assignIcon, setAssignIcon] = useState<ManagedIcon | null>(null);
  const [selectedTrackerId, setSelectedTrackerId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return icons.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (formatFilter === 'builtin' && item.isCustom) return false;
      if (formatFilter === 'custom' && !item.isCustom) return false;
      return true;
    });
  }, [icons, category, formatFilter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: icons.length };
    for (const cat of ICON_CATEGORIES) {
      map[cat.id] = icons.filter((i) => i.category === cat.id).length;
    }
    return map;
  }, [icons]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 85 * 1024) {
      onMessage?.('Please choose a PNG/JPG icon smaller than 85 KB.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const openCreateModal = () => {
    setEditingIcon(null);
    setName('');
    setNewCategory('tracker');
    setColor('#2563eb');
    setImageUrl('');
    setShowAdd(true);
  };

  const openEditModal = (icon: ManagedIcon) => {
    setEditingIcon(icon);
    setName(icon.name);
    setNewCategory(icon.category);
    setColor(icon.color || '#2563eb');
    setImageUrl(icon.imageUrl || '');
    setShowAdd(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onMessage?.('Enter a name for the icon.', true);
      return;
    }
    if (!editingIcon && !imageUrl) {
      onMessage?.('Upload a PNG, JPG, or WebP icon image.', true);
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(editingIcon);
      const url = isEdit
        ? `${API_BASE}/v1/icons/${encodeURIComponent(editingIcon!.id)}`
        : `${API_BASE}/v1/icons`;
      const payload: Record<string, unknown> = {
        name: name.trim(),
        category: newCategory,
        color,
      };
      if (!isEdit) {
        payload.symbol = 'custom';
        payload.imageUrl = imageUrl;
      } else if (imageUrl && imageUrl !== editingIcon?.imageUrl) {
        payload.imageUrl = imageUrl;
      }

      const res = await apiFetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage?.(json.error || 'Could not save icon.', true);
        return;
      }
      setName('');
      setImageUrl('');
      setEditingIcon(null);
      setShowAdd(false);
      await refresh();
      notifyIconsChanged();
      onMessage?.(
        isEdit
          ? `Updated "${json.icon.name}".`
          : `Added "${json.icon.name}" to ${newCategory} icons.`
      );
    } catch {
      onMessage?.('Cannot reach backend server.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (icon: ManagedIcon) => {
    if (!(await confirmChange(`Delete custom icon "${icon.name}"?`))) return;
    try {
      const res = await apiFetch(`${API_BASE}/v1/icons/${encodeURIComponent(icon.id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage?.(json.error || 'Unable to delete icon.', true);
        return;
      }
      await refresh();
      notifyIconsChanged();
      onMessage?.(`Deleted "${icon.name}".`);
    } catch {
      onMessage?.('Cannot reach backend server.', true);
    }
  };

  const handleAssignToVehicle = async (vehicleId: string, iconId: string) => {
    setAssigningId(vehicleId);
    try {
      const res = await apiFetch(`${API_BASE}/v1/vehicles/${encodeURIComponent(vehicleId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iconId }),
      });
      if (!res.ok) {
        const json = await res.json();
        onMessage?.(json.error || 'Failed to assign icon.', true);
        return;
      }
      await onRefreshVehicles?.();
      onMessage?.('Tracker icon updated. It now appears in tables and on the live map.');
    } catch {
      onMessage?.('Cannot reach backend server.', true);
    } finally {
      setAssigningId(null);
    }
  };

  const columns: ColumnDef<ManagedIcon, unknown>[] = [
    {
      id: 'icon',
      accessorFn: (item) => `${item.name} ${item.id}`,
      header: 'Icon',
      cell: ({ row }) => {
        const icon = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-muted/40 border border-line flex items-center justify-center shrink-0 p-1">
              <ManagedIconGlyph icon={icon} size={28} />
            </div>
            <div>
              <div className="font-bold text-ink">{icon.name}</div>
              <div className="text-xs text-subtle font-mono">{icon.id}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-muted text-ink">
          <span className="size-2 rounded-full" style={{ backgroundColor: row.original.color }} />
          {row.original.category}
        </span>
      ),
    },
    {
      id: 'source',
      header: 'Format',
      accessorFn: (item) => (item.isCustom ? 'Uploaded image' : 'Built-in 2D PNG'),
      cell: ({ row }) => (
        <span className="text-xs text-subtle">
          {row.original.isCustom ? 'Uploaded image' : 'Built-in 2D PNG'}
        </span>
      ),
    },
    {
      id: 'usage',
      header: 'Usage',
      cell: ({ row }) => {
        const icon = row.original;
        if (icon.category !== 'tracker') {
          return <span className="text-xs text-subtle">Map / landmark asset</span>;
        }
        const count = vehicles.filter((v) => (v.iconId || 'truck') === icon.id).length;
        return (
          <span className="text-xs font-semibold text-ink">
            {count} tracker{count === 1 ? '' : 's'}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const icon = row.original;
        return (
          <div className="flex items-center gap-2">
            {icon.category === 'tracker' && vehicles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTrackerId(null);
                  setAssignIcon(icon);
                }}
                className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 cursor-pointer"
              >
                Assign
              </button>
            )}
            {icon.isCustom && (
              <>
                <button
                  type="button"
                  onClick={() => openEditModal(icon)}
                  title="Edit custom icon"
                  className="p-1.5 rounded-lg text-subtle hover:text-primary hover:bg-primary/10 cursor-pointer"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(icon)}
                  title="Delete custom icon"
                  className="p-1.5 rounded-lg text-subtle hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <section className="management-page flex flex-col min-w-0">
      <DataTable<ManagedIcon>
        title="Icon Manager"
        preferenceKey="gy.icons.table"
        searchPlaceholder="Search tracker, landmark, geofence, or alert icons..."
        features={['search', 'columns', 'sort', 'pagination']}
        data={filtered}
        getRowId={(item) => item.id}
        columns={columns}
        topActions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:brightness-95 cursor-pointer"
          >
            <Plus size={15} />
            Add Icon (PNG / JPG)
          </button>
        }
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="table-tool"
              aria-label="Filter icon type"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'all' | IconCategory)}
            >
              <option value="all">All types ({counts.all})</option>
              {ICON_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label} ({counts[cat.id] || 0})
                </option>
              ))}
            </select>
            <select
              className="table-tool"
              aria-label="Filter icon format"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as 'all' | 'builtin' | 'custom')}
            >
              <option value="all">All formats</option>
              <option value="builtin">Built-in 2D PNG</option>
              <option value="custom">Uploaded custom</option>
            </select>
            {(category !== 'all' || formatFilter !== 'all') && (
              <button
                type="button"
                className="ink"
                onClick={() => {
                  setCategory('all');
                  setFormatFilter('all');
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        }
      />

      {/* Add / Edit Custom PNG/JPG Icon Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-icon-title"
        >
          <form
            onSubmit={handleSave}
            className="bg-surface border border-line rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="add-icon-title" className="text-base font-bold text-ink">
                {editingIcon ? `Edit "${editingIcon.name}"` : 'Upload Custom 2D Icon'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setEditingIcon(null);
                }}
                className="p-1 rounded-lg text-subtle hover:text-ink cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-ink">
              <span>Icon Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Container Trailer 2D"
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-semibold text-ink">
                <span>Category</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as IconCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-normal outline-none focus:border-primary"
                >
                  {ICON_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs font-semibold text-ink">
                <span>Badge Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-9 w-12 rounded-lg border border-line bg-surface cursor-pointer"
                  />
                  <span className="text-xs font-mono text-subtle">{color}</span>
                </div>
              </label>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-ink">
                Upload 2D PNG / JPG / WebP Image (max 85 KB)
              </span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-muted/40 hover:bg-muted text-xs font-semibold text-ink cursor-pointer">
                  <Upload size={14} />
                  {imageUrl ? 'Replace image' : 'Choose PNG / JPG'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="size-11 object-contain rounded-xl border border-line bg-muted/30 p-1"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setEditingIcon(null);
                }}
                className="px-4 py-2 rounded-xl border border-line text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : editingIcon ? 'Update Icon' : 'Save Icon'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Assign Tracker Icon Modal using CommonTrackersTable */}
      {assignIcon && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface border border-line rounded-2xl w-full max-w-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-10 rounded-xl bg-muted/40 border border-line flex items-center justify-center p-1">
                  <ManagedIconGlyph icon={assignIcon} size={24} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Assign &ldquo;{assignIcon.name}&rdquo;</h3>
                  <p className="text-[11px] text-subtle">
                    Select a tracker row from the table, then click Assign to Tracker
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssignIcon(null)}
                className="p-1 rounded-lg text-subtle hover:text-ink cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[55vh] flex flex-col overflow-hidden [&_.portal-table]:!h-[48vh] [&_.portal-table]:!min-h-[300px]">
              <CommonTrackersTable
                title="Select tracker"
                preferenceKey="gy.icons.assign.trackers"
                vehicles={vehicles}
                columns={['vehicle', 'fleet', 'status']}
                features={['search', 'pagination', 'sort']}
                initialPageSize={10}
                activeRowId={selectedTrackerId}
                onRowClick={(v) => setSelectedTrackerId(v.vehicleId)}
                searchPlaceholder="Search tracker, ID or fleet..."
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-subtle">
                {selectedTrackerId
                  ? `Selected: ${
                      vehicles.find((v) => v.vehicleId === selectedTrackerId)?.registrationNumber ||
                      selectedTrackerId
                    }`
                  : 'Click any tracker row above to select it'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAssignIcon(null)}
                  className="px-4 py-2 rounded-xl border border-line text-xs font-semibold text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedTrackerId || assigningId === selectedTrackerId}
                  onClick={async () => {
                    if (!selectedTrackerId) return;
                    await handleAssignToVehicle(selectedTrackerId, assignIcon.id);
                    setAssignIcon(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Check size={14} />
                  {assigningId ? 'Assigning...' : 'Assign to Tracker'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
