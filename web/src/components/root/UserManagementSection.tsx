'use client';

import React, { useMemo, useState } from 'react';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import type { PermissionKey } from '@shared/permissions';
import type { AuthUser, LicenseQuota } from '@shared/types';
import { DataTable } from '@/components/ui/DataTable';
import { UserWizardModal } from '@/components/root/UserWizardModal';
import { getStoredToken } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface UserManagementSectionProps {
  actorRole: AuthUser['role'];
  actorPermissions: PermissionKey[];
  actorLicense?: LicenseQuota;
  users: AuthUser[];
  onRefresh: () => Promise<void>;
  onMessage: (notice: string, isError?: boolean) => void;
  t: (key: string, fallback: string) => string;
}

function getExpiryBadge(user: AuthUser): { label: string; style: string } {
  if (user.status === 'suspended') {
    return { label: 'Inactive', style: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
  if (user.expiresAt) {
    const diffDays = Math.ceil(
      (new Date(user.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays < 0) {
      return { label: 'Expired', style: 'bg-rose-100 text-rose-800 border-rose-200' };
    }
    if (diffDays <= 14) {
      return { label: 'Expiring', style: 'bg-sky-100 text-sky-800 border-sky-200' };
    }
  }
  return { label: 'Active', style: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
}

export function UserManagementSection({
  actorRole,
  actorPermissions,
  actorLicense,
  users,
  onRefresh,
  onMessage,
  t,
}: UserManagementSectionProps) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [activeRowId, setActiveRowId] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]),
    [rowSelection]
  );

  const handleOpenAdd = () => {
    setEditingUser(null);
    setWizardOpen(true);
  };

  const handleOpenEdit = (target?: AuthUser) => {
    const found = target || users.find((u) => u.id === (selectedIds[0] || activeRowId));
    if (!found) {
      onMessage('Select a user row first to edit.', true);
      return;
    }
    setEditingUser(found);
    setWizardOpen(true);
  };

  const handleRemoveSelected = async () => {
    if (selectedIds.length === 0) {
      onMessage('Select at least one user checkbox to remove.', true);
      return;
    }
    const token = getStoredToken();
    try {
      const res = await fetch(`${API_BASE}/v1/users`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userIds: selectedIds }),
      });
      const json = await res.json();
      if (!res.ok) {
        onMessage(json.error || 'Could not remove selected users.', true);
        return;
      }
      setRowSelection({});
      onMessage(`Removed ${selectedIds.length} user(s).`);
      await onRefresh();
    } catch {
      onMessage('Cannot reach backend server.', true);
    }
  };

  const columns: ColumnDef<AuthUser, unknown>[] = [
    {
      accessorKey: 'username',
      header: 'Username',
      cell: ({ row }) => (
        <span className="font-semibold">
          {row.original.username}
          <span className="ml-1.5 text-[10px] uppercase opacity-75">({row.original.role})</span>
        </span>
      ),
    },
    {
      accessorKey: 'fleetName',
      header: 'Company Name',
    },
    {
      accessorKey: 'fullName',
      header: 'Name',
    },
    {
      id: 'licenses',
      header: 'Licenses',
      accessorFn: (u) => u.license.maxVehicles,
      cell: ({ row }) => (
        <span className="gy-ui-num font-semibold">
          {row.original.license.usedVehicles}/{row.original.license.maxVehicles}
        </span>
      ),
    },
    {
      id: 'permissionsCount',
      header: 'Features',
      accessorFn: (u) => u.permissions.length,
      cell: ({ row }) => (
        <span className="text-xs opacity-80">{row.original.permissions.length} enabled</span>
      ),
    },
    {
      id: 'statusBadge',
      header: 'Status',
      accessorFn: (u) => getExpiryBadge(u).label,
      cell: ({ row }) => {
        const badge = getExpiryBadge(row.original);
        return (
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.style}`}
          >
            {badge.label}
          </span>
        );
      },
    },
    {
      id: 'countryPhone',
      header: 'Country',
      accessorFn: (u) => u.country,
      cell: ({ row }) => (
        <span className="text-xs">
          {row.original.country}
          {row.original.phone ? ` (${row.original.dialCode} ${row.original.phone})` : ''}
        </span>
      ),
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <DataTable
        title={t('USER_MANAGEMENT', 'Users')}
        data={users}
        columns={columns}
        getRowId={(u) => u.id}
        searchPlaceholder={`${t('SEARCH', 'Search')} username, company, name...`}
        selectable
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        activeRowId={activeRowId}
        onRowClick={(u) => {
          setActiveRowId(u.id);
        }}
        emptyText="No sub-users under your account yet. Click ADD to create one."
        topActions={
          <>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-3 py-1.5 rounded-lg bg-[#1467e8] hover:bg-blue-700 text-white uppercase cursor-pointer"
            >
              {t('ADD', 'ADD')}
            </button>
            <button
              type="button"
              onClick={() => handleOpenEdit()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#102c4a] uppercase cursor-pointer"
            >
              {t('EDIT', 'EDIT')}
            </button>
            <button
              type="button"
              onClick={handleRemoveSelected}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-700 uppercase cursor-pointer"
            >
              {t('REMOVE', 'REMOVE')}
            </button>
          </>
        }
      />

      <UserWizardModal
        open={wizardOpen}
        actorRole={actorRole}
        actorPermissions={actorPermissions}
        actorLicense={actorLicense}
        editingUser={editingUser}
        onClose={() => setWizardOpen(false)}
        onSaved={async (msg) => {
          onMessage(msg);
          await onRefresh();
        }}
        onError={(err) => onMessage(err, true)}
      />
    </div>
  );
}
