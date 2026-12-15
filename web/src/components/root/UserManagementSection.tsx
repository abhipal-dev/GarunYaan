'use client';
import { permissionLabel } from '@/lib/permissionLabels';
import { confirmChange, Fields, RecordDrawer } from '@/components/ui/RecordDrawer';

import { Avatar, LicenseHistory, AssignedTrackers } from './AccountDetails';
import { Users, UserCheck, Clock, ShieldAlert, Plus } from 'lucide-react';
import { StatusFilters } from './StatusFilters';
import { usePreferences } from '../Preferences';
import React, { useEffect, useMemo, useState } from 'react';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import type { PermissionKey } from '@shared/permissions';
import type { AuthUser, LicenseQuota, LicensedVehicle } from '@shared/types';
import { DataTable } from '@/components/ui/DataTable';
import { UserWizardModal } from '@/components/root/UserWizardModal';
import { apiFetch } from '@/lib/session';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface UserManagementSectionProps {
  initialAction?: string;
  actorRole: AuthUser['role'];
  actorPermissions: PermissionKey[];
  actorLicense?: LicenseQuota;
  users: AuthUser[];
  vehicles?: LicensedVehicle[];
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
    if (diffDays <= 0) {
      return { label: 'Expired', style: 'bg-rose-100 text-rose-800 border-rose-200' };
    }
    if (diffDays <= 14) {
      return { label: 'Expiring', style: 'bg-sky-100 text-sky-800 border-sky-200' };
    }
  }
  return { label: 'Active', style: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
}

export function UserManagementSection({
  initialAction,
  actorRole,
  actorPermissions,
  actorLicense,
  users,
  vehicles = [],
  onRefresh,
  onMessage,
  t,
}: UserManagementSectionProps) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [activeRowId, setActiveRowId] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(initialAction === 'add');
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);

  const { prefs } = usePreferences();
  const [detailsTab, setDetailsTab] = useState('Overview');
  const [details, setDetails] = useState<AuthUser | null>(null);
  const [role, setRole] = useState(
    initialAction === 'admin'
      ? 'admin'
      : initialAction === 'fleet' || initialAction === 'available' || initialAction === 'full'
      ? 'fleet'
      : ''
  );
  const [capacity, setCapacity] = useState(
    initialAction === 'full' ? 'full' : initialAction === 'available' ? 'available' : ''
  );
  useEffect(() => {
    const account = new URLSearchParams(location.search).get('account');
    if (!account) return;
    const found = users.find((u) => u.id === account);
    if (found) {
      setDetails(found);
      history.replaceState(null, '', location.pathname + location.hash);
    }
  }, [users]);
  const [filter, setFilter] = useState(
    initialAction === 'renew' ? 2 : initialAction === 'restricted' ? 3 : 0
  );
  const groups = useMemo(() => {
    const buckets: AuthUser[][] = [users, [], [], []];
    for (const user of users) {
      const status = getExpiryBadge(user).label;
      buckets[status === 'Active' ? 1 : status === 'Expiring' ? 2 : 3].push(user);
    }
    return buckets;
  }, [users]);

  const results = useMemo(
    () =>
      groups[filter].filter(
        (u) =>
          (!role || u.role === role) &&
          (!capacity || u.license.usedVehicles >= u.license.maxVehicles === (capacity === 'full'))
      ),
    [groups, filter, role, capacity]
  );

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
    if (!(await confirmChange(`Remove ${selectedIds.length} selected account(s)?`))) return;
    try {
      const res = await apiFetch(`${API_BASE}/v1/users`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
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

  const assigned = useMemo(() => {
    if (!details) return [];
    const fleets = new Set([details.fleetId]);
    if (details.role === 'admin')
      for (const user of users) if (user.parentId === details.id) fleets.add(user.fleetId);
    return vehicles.filter((v) => fleets.has(v.fleetId));
  }, [details, users, vehicles]);
  const columns: ColumnDef<AuthUser, unknown>[] = [
    {
      id: 'account',
      accessorFn: (u) => [u.username, u.fullName, u.role].join(' '),
      header: 'Account',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setDetails(row.original)}
          className="flex items-center gap-3 text-start cursor-pointer hover:text-primary"
        >
          <Avatar photo={row.original.avatar} name={row.original.fullName || row.original.username} />
          <span>
            <strong className="block">{row.original.fullName || row.original.username}</strong>
            <span className="text-xs text-subtle">@{row.original.username}</span>
          </span>
        </button>
      ),
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => <span className="chip capitalize">{row.original.role}</span>,
    },
    { accessorKey: 'fleetName', header: 'Organization' },
    {
      accessorKey: 'expiresAt',
      header: 'Expiry',
      cell: ({ row }) =>
        row.original.expiresAt
          ? new Date(row.original.expiresAt).toLocaleDateString(prefs.date)
          : 'No expiry',
    },
    {
      id: 'licenses',
      header: 'Licenses',
      accessorFn: (u) => u.license.maxVehicles,
      cell: ({ row }) => (
        <span className="gy-ui-num font-semibold">
          {row.original.license.usedVehicles}/{row.original.license.maxVehicles}
          <span className="block mt-1 h-1.5 w-24 rounded-full bg-elevated overflow-hidden">
            <span
              className="block h-full bg-primary"
              style={{
                width:
                  Math.min(
                    100,
                    (100 * row.original.license.usedVehicles) /
                      Math.max(1, row.original.license.maxVehicles)
                  ) + '%',
              }}
            />
          </span>
        </span>
      ),
    },
    {
      id: 'permissionsCount',
      header: 'Permissions',
      accessorFn: (u) => u.permissions.length,
      cell: ({ row }) => (
        <button
          className="text-primary"
          title={row.original.permissions.map((k) => permissionLabel(k, t)).join(', ')}
          onClick={() => {
            setDetailsTab('Permissions');
            setDetails(row.original);
          }}
        >
          {row.original.permissions.length} enabled
        </button>
      ),
    },
    {
      id: 'statusBadge',
      header: 'Status',
      accessorFn: (u) => getExpiryBadge(u).label,
      cell: ({ row }) => {
        const badge = getExpiryBadge(row.original);
        return (
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.style}`}>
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
    {
      header: 'Actions',
      cell: ({ row }) => (
        <button className="quiet" onClick={() => handleOpenEdit(row.original)}>
          Edit
        </button>
      ),
    },
  ];

  return (
    <div className="management-page flex flex-col min-w-0">
      <div className="section-intro">
        <div>
          <h1 className="record-heading font-bold">
            <Users />
            User management
          </h1>
          <p className="text-sm text-subtle mt-1">
            Review access, license capacity and renewals. Select an account to see its details.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-3 py-1.5 rounded-lg bg-primary hover:brightness-95 text-on-primary uppercase cursor-pointer"
        >
          <Plus className="inline size-4 mr-1" />
          Add user
        </button>
      </div>
      {details && (
        <RecordDrawer
          identity={<Avatar photo={details.avatar} name={details.fullName || details.username} />}
          initialTab={detailsTab}
          title={details.fullName || details.username}
          close={() => {
            setDetails(null);
            setDetailsTab('Overview');
          }}
          sections={{
            Overview: (
              <Fields
                items={{
                  Username: details.username,
                  Company: details.fleetName,
                  Role: details.role,
                  Status: getExpiryBadge(details).label,
                  Phone: details.phone && details.dialCode + ' ' + details.phone,
                  Country: details.country,
                  Expiry: details.expiresAt?.slice(0, 10) || 'No expiry',
                }}
              />
            ),
            Permissions: (
              <div className="flex flex-wrap gap-2">
                {details.permissions.length
                  ? details.permissions.map((key) => (
                      <span className="chip" key={key}>
                        {permissionLabel(key, t)}
                      </span>
                    ))
                  : 'No features enabled.'}
              </div>
            ),
            Licenses: (
              <div className="space-y-4">
                <Fields
                  items={{
                    Plan: details.planTier,
                    Allocated: details.license.maxVehicles,
                    Used: details.license.usedVehicles,
                    Available: Math.max(0, details.license.maxVehicles - details.license.usedVehicles),
                  }}
                />
                <LicenseHistory records={details.licenseHistory ?? []} />
              </div>
            ),
            Trackers: <AssignedTrackers records={assigned} />,
          }}
        >
          <button
            className="primary"
            onClick={() => {
              setDetailsTab('Overview');
              handleOpenEdit(details);
              setDetails(null);
            }}
          >
            Edit account
          </button>
        </RecordDrawer>
      )}
      <StatusFilters
        active={filter}
        onChange={(index) => {
          setFilter(index);
          setRowSelection({});
          setActiveRowId(null);
        }}
        items={[
          { label: 'All accounts', count: users.length, icon: Users, hint: 'Managed by you' },
          { label: 'Active', count: groups[1].length, icon: UserCheck, hint: 'No renewal due soon' },
          { label: 'Expiring soon', count: groups[2].length, icon: Clock, hint: 'Within 14 days' },
          {
            label: 'Restricted',
            count: groups[3].length,
            icon: ShieldAlert,
            hint: 'Suspended or expired',
          },
        ]}
      />
      <DataTable
        initialPageSize={25}
        title="User directory"
        preferenceKey="gy.users.columns"
        data={results}
        refresh={onRefresh}
        exportRow={(u) => ({
          Username: u.username,
          Name: u.fullName,
          Company: u.fleetName,
          Role: u.role,
          Permissions: u.permissions.map((k) => permissionLabel(k, t)).join(', '),
          Status: getExpiryBadge(u).label,
          Expiry: u.expiresAt || '',
          Used: u.license.usedVehicles,
          Capacity: u.license.maxVehicles,
        })}
        filters={
          <div className="flex gap-2 flex-wrap">
            {actorRole === 'root' && (
              <select
                className="table-tool"
                aria-label="Role"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setRowSelection({});
                  setActiveRowId(null);
                }}
              >
                <option value="">All roles</option>
                <option value="admin">Admin</option>
                <option value="fleet">Fleet</option>
              </select>
            )}
            <select
              className="table-tool"
              aria-label="License capacity"
              value={capacity}
              onChange={(e) => {
                setCapacity(e.target.value);
                setRowSelection({});
                setActiveRowId(null);
              }}
            >
              <option value="">All licenses</option>
              <option value="full">At capacity</option>
              <option value="available">Space available</option>
            </select>
            {(role || capacity || filter > 0) && (
              <button
                className="ink"
                onClick={() => {
                  setRole('');
                  setCapacity('');
                  setFilter(0);
                  setRowSelection({});
                  setActiveRowId(null);
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        }
        columns={columns}
        getRowId={(u) => u.id}
        searchPlaceholder={`${t('SEARCH', 'Search')} username, company, name...`}
        selectable
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        activeRowId={activeRowId}
        onRowClick={(u) => {
          setActiveRowId(u.id);
          setDetails(u);
        }}
        emptyText={
          users.length
            ? 'No accounts match this filter.'
            : 'Add a user to assign licenses and configure access.'
        }
        topActions={
          <>
            {(selectedIds.length > 0 || activeRowId) && (
              <>
                {' '}
                <button
                  type="button"
                  disabled={selectedIds.length > 1 || (!selectedIds.length && !activeRowId)}
                  onClick={() => handleOpenEdit()}
                  className="px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-elevated text-ink uppercase cursor-pointer"
                >
                  {t('EDIT', 'Edit')}
                </button>
                <button
                  type="button"
                  disabled={!selectedIds.length}
                  onClick={handleRemoveSelected}
                  className="px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-rose-50 hover:text-rose-700 text-ink uppercase cursor-pointer"
                >
                  {t('REMOVE', 'Remove')}
                </button>
              </>
            )}{' '}
          </>
        }
      />

      <UserWizardModal
        t={t}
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
