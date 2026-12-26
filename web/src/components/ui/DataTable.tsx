'use client';

import { preferenceId } from '@/lib/preferences';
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
import {
  Table2,
  type LucideIcon,
  ArrowUpDown,
  Search,
  Download,
  Columns3,
  RefreshCw,
} from 'lucide-react';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

export type TableFeatureKey =
  | 'search'
  | 'columns'
  | 'export'
  | 'refresh'
  | 'pagination'
  | 'sort'
  | 'selection';

export interface DataTableProps<TData> {
  query?: string;
  paginationFilter?: string;
  onQuery?: (value: string) => void;
  liveRows?: boolean;
  preferenceKey?: string;
  icon?: LucideIcon;
  title?: string;
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  getRowId?: (row: TData) => string;
  searchPlaceholder?: string;
  searchDebounceMs?: number;
  features?: TableFeatureKey[];
  initialPageSize?: number;
  selectable?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
  activeRowId?: string | null;
  onRowClick?: (row: TData) => void;
  topActions?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  footerExtra?: React.ReactNode;
  emptyText?: string;
  compact?: boolean;
  className?: string;
  refresh?: () => Promise<void>;
  exportRow?: (value: TData) => Record<string, string | number>;
  filters?: React.ReactNode;
}

export function DataTable<TData>({
  query,
  paginationFilter,
  onQuery,
  liveRows,
  preferenceKey,
  icon: Icon = Table2,
  title,
  data,
  columns,
  getRowId,
  searchPlaceholder = 'Search...',
  searchDebounceMs = 250,
  features,
  initialPageSize = 10,
  selectable = false,
  rowSelection = {},
  onRowSelectionChange,
  activeRowId,
  onRowClick,
  topActions,
  toolbarExtra,
  footerExtra,
  emptyText = 'No records found.',
  compact = false,
  className = 'min-w-0',
  refresh,
  exportRow,
  filters,
}: DataTableProps<TData>) {
  const hasFeature = (key: TableFeatureKey, fallback: boolean) =>
    features ? features.includes(key) : fallback;

  const searchEnabled = hasFeature('search', true);
  const columnsEnabled = hasFeature('columns', !liveRows);
  const exportEnabled = hasFeature('export', !!exportRow) && !!exportRow;
  const refreshEnabled = hasFeature('refresh', !!refresh) && !!refresh;
  const paginationEnabled = hasFeature('pagination', true);
  const sortEnabled = hasFeature('sort', true);
  const selectionEnabled = hasFeature('selection', selectable);

  const [busy, setBusy] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [localFilter, setGlobalFilter] = useState('');
  const [searchInput, setSearchInput] = useState(query ?? '');
  const debouncedInput = useDebouncedValue(searchInput, searchDebounceMs);

  React.useEffect(() => {
    if (query !== undefined && query !== searchInput) {
      setSearchInput(query);
    }
  }, [query]);

  React.useEffect(() => {
    if (onQuery) {
      if (debouncedInput !== query) onQuery(debouncedInput);
    } else {
      setGlobalFilter(debouncedInput);
    }
  }, [debouncedInput]);

  const globalFilter = query ?? localFilter;
  const allColumns: ColumnDef<TData, unknown>[] = selectionEnabled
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
    columnResizeMode: 'onChange',
    data,
    columns: allColumns,
    manualFiltering: !!onQuery,
    autoResetPageIndex: !liveRows,
    getRowId,
    state: {
      sorting,
      globalFilter,
      rowSelection,
    },
    initialState: {
      pagination: { pageSize: paginationEnabled ? initialPageSize : Math.max(data.length, 100) },
    },
    enableSorting: sortEnabled,
    enableRowSelection: selectionEnabled,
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

  function download() {
    if (!exportRow) return;
    const rows = table.getSortedRowModel().rows.map((row) => exportRow(row.original));
    if (!rows.length) return;
    const encode = (value: string | number) => {
      const raw = String(value);
      const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const csv = [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))]
      .map((row) => row.map(encode).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'GarunYaan-' + (title || 'records') + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const totalFiltered = table.getFilteredRowModel().rows.length;
  const pageCount = Math.max(1, table.getPageCount());

  React.useEffect(() => {
    if (!preferenceKey) return;
    try {
      const prefs = JSON.parse(localStorage.getItem(preferenceKey) || '{}');
      if ([10, 25, 50].includes(prefs.size)) table.setPageSize(prefs.size);
      if (prefs.visibility && table.getAllLeafColumns().some((c) => prefs.visibility[c.id] !== false))
        table.setColumnVisibility(prefs.visibility);
    } catch {}
  }, [preferenceKey, table]);
  const visibility = table.getState().columnVisibility;
  React.useEffect(() => {
    if (preferenceKey)
      try {
        localStorage.setItem(preferenceKey, JSON.stringify({ size: pageSize, visibility }));
      } catch {}
  }, [preferenceKey, pageSize, visibility]);
  React.useEffect(() => {
    if (pageIndex >= pageCount) table.setPageIndex(pageCount - 1);
  }, [pageCount, pageIndex, table]);
  React.useEffect(() => {
    if (liveRows) table.setPageIndex(0);
  }, [globalFilter, paginationFilter, liveRows, table, sorting]);

  type SavedView = {
    name: string; search: string; sorting: SortingState; visibility: Record<string,boolean>;
    size: number; widths: Record<string,number>; order: string[];
  };
  const [views, setViews] = useState<SavedView[]>([]);
  const [viewName, setViewName] = useState('');
  const [storageError, setStorageError] = useState(false);
  const viewKey = 'gy.views.' + preferenceId() + '.' + preferenceKey + '.' + columns.map(c => c.id).join('-');
  React.useEffect(() => {
    setViewName('');
    try {
      const data = JSON.parse(localStorage.getItem(viewKey) || '[]');
      setViews(Array.isArray(data) ? data : []);
    } catch {setViews([])}
  }, [viewKey]);
  function saveViews(next: SavedView[]) {
    setViews(next);
    try {localStorage.setItem(viewKey, JSON.stringify(next)); setStorageError(false)}
    catch {setStorageError(true)}
  }
  function restoreView(view: SavedView) {
    setSearchInput(view.search);
    setSorting(view.sorting);
    table.setColumnVisibility(view.visibility);
    setColumnsOpen(false);
    table.setColumnSizing(view.widths);
    table.setColumnOrder(view.order);
    table.setPageSize(view.size);
    table.setPageIndex(0);
    setViewName(view.name);
  }
  const ordered = table.getSortedRowModel().rows;
  const selectedIndex = liveRows && activeRowId ? ordered.findIndex((r) => r.id === activeRowId) : -1;
  const body = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (selectedIndex < 0) return;
    table.setPageIndex(Math.floor(selectedIndex / pageSize));
    const handle = requestAnimationFrame(() => {
      const box = body.current,
        row = box?.querySelector<HTMLElement>('tr[aria-selected=true]');
      if (box && row) box.scrollTop = row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2;
    });
    return () => cancelAnimationFrame(handle);
  }, [activeRowId, selectedIndex, pageSize, table]);
  React.useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [pageIndex, globalFilter, paginationFilter, sorting]);
  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length;

  return (
    <div
      className={`portal-table ${
        liveRows ? 'device-list' : ''
      } bg-surface border border-line rounded-2xl shadow-sm overflow-hidden flex flex-col w-full ${className}`}
    >
      {/* Top Bar */}
      {(title || topActions) && (
        <div className="px-4 py-3 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-3 shrink-0">
          <h2 className="record-heading font-display font-bold text-base text-ink">
            {title && <Icon size={18} aria-hidden />}
            {title}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold [&_button:disabled]:opacity-40 [&_button:disabled]:cursor-not-allowed">
            {refreshEnabled && (
              <button
                className="table-tool"
                aria-label="Refresh"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await refresh?.();
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <RefreshCw className={busy ? 'animate-spin' : ''} size={15} />
              </button>
            )}
            {columnsEnabled && (
              <button
                className="table-tool"
                aria-expanded={columnsOpen}
                onClick={() => setColumnsOpen(!columnsOpen)}
              >
                <Columns3 size={15} />
                Columns & views
              </button>
            )}
            {exportEnabled && (
              <button className="table-tool" disabled={!totalFiltered} onClick={download}>
                <Download size={15} />
                Export CSV
              </button>
            )}
            {topActions}
          </div>
        </div>
      )}

      {columnsOpen && (
        <div className="flex flex-wrap gap-4 p-4 text-xs bg-canvas border-b border-line">
          {preferenceKey && <div className="gy-view-tools">
            <input aria-label="View name" placeholder="Name this view" maxLength={40} value={viewName} onChange={e => setViewName(e.target.value)} />
            <button type="button" disabled={!viewName.trim()} onClick={() => {
              const name = viewName.trim();
              saveViews([...views.filter(v => v.name !== name), {
                name, search: searchInput, sorting, visibility, size: pageSize,
                widths: table.getState().columnSizing, order: table.getState().columnOrder
              }]);
            }}>{views.some(v => v.name === viewName.trim()) ? 'Update view' : 'Save view'}</button>
            <button type="button" onClick={() => {table.resetColumnSizing(); table.resetColumnOrder()}}>Reset layout</button>
            {views.map(v => <span key={v.name}>
              <button type="button" onClick={() => restoreView(v)}>{v.name}</button>
              <button type="button" aria-label={'Remove '+v.name} onClick={() => saveViews(views.filter(x => x.name !== v.name))}>×</button>
            </span>)}
            <small>{storageError ? 'Storage unavailable. Changes last until reload.' : 'Search, columns and sorting are saved in this browser.'}</small>
          </div>}
          {table
            .getAllLeafColumns()
            .filter((col) => col.id !== '__select')
            .map((col) => (
              <label key={col.id} className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={col.getIsVisible()}
                  disabled={
                    col.getIsVisible() && table.getVisibleLeafColumns().length <= (selectable ? 2 : 1)
                  }
                  onChange={col.getToggleVisibilityHandler()}
                />
                {String(col.columnDef.header)}
              </label>
            ))}
        </div>
      )}
      {!!selectedCount && (
        <div className="flex items-center justify-between bg-tint text-primary px-5 py-2 text-sm">
          <span>{selectedCount} selected</span>
          <button onClick={() => onRowSelectionChange?.({})}>Clear selection</button>
        </div>
      )}
      {(filters || searchEnabled || toolbarExtra) && (
        <div className="px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {filters}
            {toolbarExtra}
          </div>
          {searchEnabled && (
            <div className="flex items-center max-w-full rounded-xl border border-line overflow-hidden bg-canvas focus-within:border-primary">
              <input
                type="search"
                aria-label={searchPlaceholder}
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  onRowSelectionChange?.({});
                }}
                placeholder={searchPlaceholder}
                className={`px-3 py-1.5 text-xs text-ink outline-none ${
                  compact ? 'w-32 sm:w-40' : 'w-44 sm:w-64'
                }`}
              />
              <span className="order-first pl-3 py-2 text-subtle flex items-center justify-center">
                <Search className="w-3.5 h-3.5" />
              </span>
            </div>
          )}
        </div>
      )}

      {/* Scrollable Table Body stretches to fill all remaining window height */}
      <div ref={body} className="table-scroll">
        <table className="w-full text-start text-xs sm:text-sm">
          <thead className="sticky top-0 z-10 bg-canvas border-y border-line text-xs uppercase tracking-wider font-semibold text-subtle">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      aria-sort={
                        header.column.getIsSorted() === 'asc'
                          ? 'ascending'
                          : header.column.getIsSorted() === 'desc'
                          ? 'descending'
                          : undefined
                      }
                      key={header.id}
                      draggable={columnsEnabled && !table.getState().columnSizingInfo.isResizingColumn && header.column.id !== '__select'}
                      onDragStart={e => e.dataTransfer.setData('application/x-gy-column',header.column.id)}
                      onDragOver={e => {if(columnsEnabled) e.preventDefault()}}
                      onDrop={e => {
                        const ids = table.getAllLeafColumns().map(c => c.id);
                        const from = ids.indexOf(e.dataTransfer.getData('application/x-gy-column'));
                        const to = ids.indexOf(header.column.id);
                        if (from < 0 || to < 0 || ids[to] === '__select' || ids[from] === '__select') return;
                        ids.splice(to,0,ids.splice(from,1)[0]);
                        table.setColumnOrder(ids);
                      }}
                      style={table.getState().columnSizing[header.column.id] ? {minWidth:header.getSize(),width:header.getSize()} : undefined}
                      className="px-4 py-3 whitespace-nowrap"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 uppercase tracking-wider font-semibold cursor-pointer hover:text-primary"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span className="text-primary">
                            {header.column.getIsSorted() === 'asc' ? (
                              <span>&uarr;</span>
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <span>&darr;</span>
                            ) : (
                              <ArrowUpDown className="size-3 text-subtle" />
                            )}
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                      {columnsEnabled && header.column.id !== '__select' && <span
                        role="separator" aria-label={'Resize '+header.column.id} aria-orientation="vertical"
                        tabIndex={0} className="gy-resize"
                        onMouseDown={header.getResizeHandler()} onTouchStart={header.getResizeHandler()}
                        onDoubleClick={() => header.column.resetSize()}
                        onKeyDown={e => {
                          if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
                          e.preventDefault();
                          const width = Math.max(60,header.getSize() + (e.key === 'ArrowLeft' ? -20 : 20));
                          table.setColumnSizing(old => ({...old,[header.column.id]:width}));
                        }}/> }
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-line">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={allColumns.length} className="px-5 py-8 text-center text-sm text-subtle">
                  {globalFilter ? 'No results. Try another search.' : emptyText}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => {
                const isActive = activeRowId && row.id === activeRowId;
                return (
                  <tr
                    key={row.id}
                    tabIndex={onRowClick ? 0 : undefined}
                    aria-selected={!!isActive || row.getIsSelected()}
                    onKeyDown={(e) => {
                      if (
                        e.target === e.currentTarget &&
                        onRowClick &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault();
                        onRowClick(row.original);
                      }
                    }}
                    onClick={(e) => {
                      if (!(e.target as Element).closest('button,a,input,select,label,summary'))
                        onRowClick?.(row.original);
                    }}
                    className={`transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${
                      isActive || row.getIsSelected() ? 'bg-tint' : 'bg-surface hover:bg-canvas'
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={
                          compact ? 'px-4 py-3 whitespace-nowrap' : 'px-4 py-4 whitespace-nowrap'
                        }
                      >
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
      {paginationEnabled && (
        <div className="mt-auto px-4 py-2.5 border-t border-line bg-surface flex flex-wrap items-center justify-between gap-2 text-xs text-subtle shrink-0">
          <div className="space-x-3">
            <span>
              Showing {totalFiltered === 0 ? 0 : pageIndex * pageSize + 1} –{' '}
              {Math.min((pageIndex + 1) * pageSize, totalFiltered)} of {totalFiltered}
            </span>
            {selectionEnabled && selectedCount > 0 && (
              <span className="font-semibold text-primary">{selectedCount} row(s) selected</span>
            )}
            {footerExtra}
          </div>

        <div className="pager flex items-center gap-1">
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.setPageIndex(0)}
            className="px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:bg-tint disabled:opacity-40 disabled:cursor-default cursor-pointer"
          >
            «
          </button>
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            className="px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:bg-tint disabled:opacity-40 disabled:cursor-default cursor-pointer"
          >
            ‹
          </button>
          {Array.from(
            { length: Math.min(pageCount, liveRows ? 1 : 3) },
            (_, i) =>
              Math.max(0, Math.min(pageIndex - (liveRows ? 0 : 1), pageCount - (liveRows ? 1 : 3))) + i
          ).map((n) => (
            <button
              key={n}
              aria-current={n === pageIndex ? 'page' : undefined}
              onClick={() => table.setPageIndex(n)}
            >
              {n + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            className="px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:bg-tint disabled:opacity-40 disabled:cursor-default cursor-pointer"
          >
            ›
          </button>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.setPageIndex(pageCount - 1)}
            className="px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:bg-tint disabled:opacity-40 disabled:cursor-default cursor-pointer"
          >
            »
          </button>
        </div>
        <div className="size-picker flex items-center gap-2 text-subtle">
          <span>Rows</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="px-2 py-1.5 rounded-lg border border-line bg-surface font-semibold text-ink"
          >
            {[10, 25, 50].map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </div>
      </div>
      )}
    </div>
  );
}
