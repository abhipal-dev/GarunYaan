'use client';

import React, { useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type RowSelectionState,
} from '@tanstack/react-table';
import { ArrowUpDown, Search } from 'lucide-react';

interface DataTableProps<TData> {
  title?: string;
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  getRowId?: (row: TData) => string;
  searchPlaceholder?: string;
  initialPageSize?: number;
  selectable?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
  activeRowId?: string | null;
  onRowClick?: (row: TData) => void;
  topActions?: React.ReactNode;
  emptyText?: string;
  compact?: boolean;
  className?: string;
}

export function DataTable<TData>({
  title,
  data,
  columns,
  getRowId,
  searchPlaceholder = 'Search...',
  initialPageSize = 25,
  selectable = false,
  rowSelection = {},
  onRowSelectionChange,
  activeRowId,
  onRowClick,
  topActions,
  emptyText = 'No records found.',
  compact = false,
  className = 'min-h-[calc(100vh-120px)]',
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const allColumns: ColumnDef<TData, unknown>[] = selectable
    ? [
        {
          id: '__select',
          header: ({ table }) => (
            <input
              type="checkbox"
              aria-label="Select all rows"
              checked={table.getIsAllPageRowsSelected()}
              onChange={table.getToggleAllPageRowsSelectedHandler()}
            />
          ),
          cell: ({ row }) => (
            <input
              type="checkbox"
              aria-label="Select row"
              checked={row.getIsSelected()}
              onClick={(e) => e.stopPropagation()}
              onChange={row.getToggleSelectedHandler()}
            />
          ),
          enableSorting: false,
        },
        ...columns,
      ]
    : columns;

  const table = useReactTable({
    data,
    columns: allColumns,
    getRowId,
    state: {
      sorting,
      globalFilter,
      rowSelection,
    },
    initialState: {
      pagination: { pageSize: initialPageSize },
    },
    enableRowSelection: selectable,
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: (updater) => {
      if (!onRowSelectionChange) return;
      const next = typeof updater === 'function' ? updater(rowSelection) : updater;
      onRowSelectionChange(next);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const totalFiltered = table.getFilteredRowModel().rows.length;
  const pageCount = Math.max(1, table.getPageCount());
  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length;

  return (
    <div
      className={`bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col w-full flex-1 ${className}`}
    >
      {/* Top Bar */}
      {(title || topActions) && (
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <h2 className="font-display font-bold text-base text-[#102c4a]">{title}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">{topActions}</div>
        </div>
      )}

      {/* Records + Search Strip */}
      <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-center gap-2 text-slate-600">
          <span>Records</span>
          <select
            value={pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="px-2 py-1 rounded border border-slate-300 bg-white font-semibold text-[#102c4a]"
          >
            {[10, 25, 50].map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden bg-white focus-within:border-[#1467e8]">
          <input
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className={`px-3 py-1.5 text-xs text-[#102c4a] outline-none ${
              compact ? 'w-32 sm:w-40' : 'w-44 sm:w-64'
            }`}
          />
          <span className="px-2.5 py-1.5 bg-[#061a31] text-white flex items-center justify-center">
            <Search className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Scrollable Table Body stretches to fill all remaining window height */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#e8effc] border-b border-slate-200 text-xs font-bold text-[#102c4a]">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th key={header.id} className="px-4 py-3 whitespace-nowrap">
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 font-bold cursor-pointer"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="w-3 h-3 text-slate-500" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={allColumns.length}
                  className="px-5 py-8 text-center text-sm text-slate-500"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, idx) => {
                const isActive = activeRowId && row.id === activeRowId;
                return (
                  <tr
                    key={row.id}
                    onClick={() => onRowClick?.(row.original)}
                    className={`transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${
                      isActive
                        ? 'bg-[#1467e8] text-white'
                        : idx % 2 === 1
                        ? 'bg-[#f4f7fe]/75 hover:bg-blue-50/60'
                        : 'bg-white hover:bg-blue-50/60'
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-2.5 whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer pinned cleanly at bottom */}
      <div className="mt-auto px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 shrink-0">
        <div className="space-x-3">
          <span>
            Showing ({totalFiltered === 0 ? 0 : pageIndex * pageSize + 1} -{' '}
            {Math.min((pageIndex + 1) * pageSize, totalFiltered)}) / {totalFiltered}
          </span>
          {selectable && selectedCount > 0 && (
            <span className="font-semibold text-[#1467e8]">
              {selectedCount} row(s) selected
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.setPageIndex(0)}
            className="px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
          >
            «
          </button>
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            className="px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
          >
            ‹
          </button>
          <span className="px-2.5 py-1 rounded border bg-[#1467e8] text-white border-[#1467e8] font-bold">
            {pageIndex + 1} / {pageCount}
          </span>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            className="px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
          >
            ›
          </button>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.setPageIndex(pageCount - 1)}
            className="px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
          >
            »
          </button>
        </div>
      </div>
    </div>
  );
}
