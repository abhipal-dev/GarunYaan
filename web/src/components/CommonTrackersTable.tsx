'use client';

import React, { useMemo } from 'react';
import type { ColumnDef, RowSelectionState } from '@tanstack/react-table';
import { Trash2 } from 'lucide-react';
import type { LicensedVehicle } from '@shared/types';
import { DataTable, type TableFeatureKey } from '@/components/ui/DataTable';
import { PairPhone } from '@/components/PairPhone';
import { ManagedIconGlyph } from '@/components/IconManagerSection';
import { getResolvedIcon, useIconLibrary } from '@/lib/iconLibrary';

export type TrackerColumnKey =
  | 'vehicle'
  | 'fleet'
  | 'driver'
  | 'pair'
  | 'status'
  | 'registered'
  | 'actions';

export interface CommonTrackersTableProps {
  title?: string;
  preferenceKey?: string;
  vehicles: LicensedVehicle[];
  columns?: TrackerColumnKey[];
  features?: TableFeatureKey[];
  initialPageSize?: number;
  searchPlaceholder?: string;
  emptyText?: string;
  selectable?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
  activeRowId?: string | null;
  onRowClick?: (vehicle: LicensedVehicle) => void;
  onRefresh?: () => Promise<void>;
  onToggleStatus?: (vehicle: LicensedVehicle) => void;
  onEdit?: (vehicle: LicensedVehicle) => void;
  onRemove?: (vehicle: LicensedVehicle) => void;
  topActions?: React.ReactNode;
  filters?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
}

const DEFAULT_COLUMNS: TrackerColumnKey[] = [
  'vehicle',
  'fleet',
  'driver',
  'pair',
  'status',
  'registered',
];

export function CommonTrackersTable({
  title = 'Trackers',
  preferenceKey,
  vehicles,
  columns = DEFAULT_COLUMNS,
  features = ['search', 'columns', 'export', 'refresh', 'pagination', 'sort', 'selection'],
  initialPageSize = 25,
  searchPlaceholder = 'Search tracker, label, fleet or contact...',
  emptyText = 'No trackers found.',
  selectable = false,
  rowSelection,
  onRowSelectionChange,
  activeRowId,
  onRowClick,
  onRefresh,
  onToggleStatus,
  onEdit,
  onRemove,
  topActions,
  filters,
  toolbarExtra,
}: CommonTrackersTableProps) {
  const { icons } = useIconLibrary();

  const columnDefs = useMemo(() => {
    const map: Record<TrackerColumnKey, ColumnDef<LicensedVehicle, unknown>> = {
      vehicle: {
        id: 'vehicle',
        accessorFn: (v) => [v.registrationNumber, v.vehicleLabel, v.vehicleId].join(' '),
        header: 'Tracker',
        cell: ({ row }) => {
          const v = row.original;
          const icon = getResolvedIcon(icons, v.iconId);
          return (
            <div className="flex items-center gap-2.5 text-start">
              <span
                className="size-8 rounded-lg inline-flex items-center justify-center shrink-0 border border-line bg-muted/30 p-1"
                title={icon.name}
              >
                <ManagedIconGlyph icon={icon} size={20} />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-ink truncate">{v.registrationNumber}</div>
                <div className="text-xs text-subtle truncate">{v.vehicleLabel}</div>
                <div className="text-[11px] text-subtle font-mono">{v.vehicleId}</div>
              </div>
            </div>
          );
        },
      },
      fleet: {
        id: 'fleetName',
        accessorKey: 'fleetName',
        header: 'Fleet',
      },
      driver: {
        id: 'driver',
        header: 'Contact',
        accessorFn: (v) => [v.driverName, v.driverPhone].join(' '),
        cell: ({ row }) => (
          <div>
            {row.original.driverName || 'Unassigned'}
            <div className="text-xs text-subtle">{row.original.driverPhone}</div>
          </div>
        ),
      },
      pair: {
        id: 'pair',
        header: 'Beacon',
        cell: ({ row }) => (
          <div onClick={(e) => e.stopPropagation()}>
            <PairPhone
              onChange={onRefresh || (async () => {})}
              key={row.original.vehicleId}
              id={row.original.vehicleId}
              paired={row.original.paired}
            />
          </div>
        ),
      },
      status: {
        id: 'status',
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const v = row.original;
          return (
            <button
              type="button"
              onClick={(e) => {
                if (!onToggleStatus) return;
                e.stopPropagation();
                onToggleStatus(v);
              }}
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                onToggleStatus ? 'cursor-pointer' : ''
              } ${
                v.status === 'active'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-elevated text-subtle'
              }`}
            >
              {v.status === 'active' ? 'Active' : 'Inactive'}
            </button>
          );
        },
      },
      registered: {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'Registered',
        cell: ({ row }) => (
          <span className="text-xs text-subtle">{row.original.createdAt.slice(0, 10)}</span>
        ),
      },
      actions: {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const v = row.original;
          return (
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              {onEdit && (
                <button
                  type="button"
                  className="text-primary font-semibold me-2 cursor-pointer"
                  onClick={() => onEdit(v)}
                >
                  Edit
                </button>
              )}
              {onRemove && (
                <button
                  type="button"
                  aria-label={'Remove ' + v.registrationNumber}
                  title="Release tracker license"
                  onClick={() => onRemove(v)}
                  className="p-1.5 rounded-lg text-subtle hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          );
        },
      },
    };

    return columns.map((key) => map[key]);
  }, [columns, icons, onRefresh, onToggleStatus, onEdit, onRemove]);

  return (
    <DataTable<LicensedVehicle>
      title={title}
      preferenceKey={preferenceKey}
      features={features}
      initialPageSize={initialPageSize}
      data={vehicles}
      columns={columnDefs}
      getRowId={(v) => v.vehicleId}
      searchPlaceholder={searchPlaceholder}
      emptyText={emptyText}
      selectable={selectable}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      activeRowId={activeRowId}
      onRowClick={onRowClick}
      refresh={onRefresh}
      topActions={topActions}
      filters={filters}
      toolbarExtra={toolbarExtra}
      exportRow={(v) => ({
        Name: v.registrationNumber,
        Label: v.vehicleLabel,
        Tracker: v.vehicleId,
        Fleet: v.fleetName,
        Contact: v.driverName,
        Paired: v.paired ? 'Yes' : 'No',
        Status: v.status,
        Registered: v.createdAt.slice(0, 10),
      })}
    />
  );
}
