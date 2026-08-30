import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { Button } from './button';
import { Skeleton } from './skeleton';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface DataTableSort {
  column: string;
  direction: 'asc' | 'desc';
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  sort?: DataTableSort;
  onSortChange?: (column: string) => void;
  isLoading?: boolean;
  skeletonRows?: number;
  /**
   * Opt-in row selection: pass both together to turn it on (same "presence
   * of the handler enables the feature" convention already used above for
   * sort). Selection is page-scoped by design -- whichever page passes
   * these props owns clearing selectedIds when the underlying query params
   * change, so a bulk action can never fire against rows the admin can no
   * longer see (VehiclesPage/UsersPage do this through the same
   * resetToFirstPage/page-change choke points they already use to reset
   * pagination).
   */
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  /**
   * Rendered as a bar above the table whenever selectedIds is non-empty.
   * The page builds this itself -- it alone knows what a bulk action means
   * for its own rows -- DataTable only hosts the slot.
   */
  bulkActionsBar?: ReactNode;
}

/**
 * Reusable Admin table -- every management page renders through this
 * instead of a bespoke table per feature. Row selection / bulk actions are
 * opt-in (Prompt 33 Phase M revisits Prompt 17's original "individual
 * actions only" call): VehiclesPage (bulk approve/reject) and UsersPage
 * (bulk suspend) turn it on. Payments/Subscriptions deliberately never do,
 * per that same prompt's caution against bulk financial operations.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  onRowClick,
  sort,
  onSortChange,
  isLoading = false,
  skeletonRows = 8,
  selectedIds,
  onSelectionChange,
  bulkActionsBar,
}: DataTableProps<T>) {
  const selectionEnabled = !!selectedIds && !!onSelectionChange;
  const allOnPageSelected =
    selectionEnabled && rows.length > 0 && rows.every((row) => selectedIds!.has(getRowId(row)));
  const someOnPageSelected =
    selectionEnabled && rows.some((row) => selectedIds!.has(getRowId(row)));

  function toggleSelectAll() {
    if (!selectedIds || !onSelectionChange) return;
    const next = new Set(selectedIds);
    for (const row of rows) {
      const id = getRowId(row);
      if (allOnPageSelected) next.delete(id);
      else next.add(id);
    }
    onSelectionChange(next);
  }

  function toggleRow(id: string) {
    if (!selectedIds || !onSelectionChange) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      {selectionEnabled && selectedIds!.size > 0 && bulkActionsBar && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-secondary/50 px-4 py-2.5">
          {bulkActionsBar}
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-secondary/50 text-xs uppercase text-muted-foreground">
            <tr>
              {selectionEnabled && (
                <th scope="col" className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = !allOnPageSelected && someOnPageSelected;
                    }}
                    onChange={toggleSelectAll}
                    aria-label="Select all rows on this page"
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn('px-4 py-3 text-start', column.className)}
                >
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(column.key)}
                      className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                    >
                      {column.header}
                      {sort?.column === column.key ? (
                        sort.direction === 'asc' ? (
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading &&
              Array.from({ length: skeletonRows }).map((_, index) => (
                // Skeleton placeholder rows: index is a stable, sufficient key
                // here since this list never reorders or receives real data.
                <tr key={index}>
                  {selectionEnabled && (
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-4" />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3">
                      <Skeleton className="h-4 w-full max-w-[10rem]" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading &&
              rows.map((row) => {
                const rowId = getRowId(row);
                return (
                  <tr
                    key={rowId}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(onRowClick && 'cursor-pointer hover:bg-accent/50')}
                  >
                    {selectionEnabled && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds!.has(rowId)}
                          onClick={(event) => event.stopPropagation()}
                          onChange={() => toggleRow(rowId)}
                          aria-label="Select row"
                          className="h-4 w-4 rounded border-input accent-primary"
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn('px-4 py-3 text-foreground', column.className)}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export interface PaginationBarProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({ page, pageSize, totalCount, onPageChange }: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);

  return (
    <div className="flex items-center justify-between px-1 py-3 text-sm text-muted-foreground">
      <p>
        {totalCount === 0
          ? 'No results'
          : `Showing ${rangeStart.toLocaleString()}–${rangeEnd.toLocaleString()} of ${totalCount.toLocaleString()}`}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="rounded-md p-1.5 hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="px-2 text-foreground">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="rounded-md p-1.5 hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export interface ColumnVisibilityMenuProps<T> {
  columns: DataTableColumn<T>[];
  hiddenKeys: Set<string>;
  onToggle: (key: string) => void;
  label: string;
}

/**
 * A column can only be hidden if the page opts it into this menu in the
 * first place -- callers filter their own `columns` array by `hiddenKeys`
 * before passing it to DataTable, so this component never needs to know
 * anything about table rendering itself, and the "at least one column
 * stays visible" guard lives in the page's onToggle handler, next to the
 * rest of its column list (see PaymentsPage).
 */
export function ColumnVisibilityMenu<T>({
  columns,
  hiddenKeys,
  onToggle,
  label,
}: ColumnVisibilityMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <Button variant="outline" size="sm" onClick={() => setOpen((value) => !value)}>
        <Columns3 className="h-4 w-4" aria-hidden="true" />
        {label}
      </Button>
      {open && (
        <div className="absolute end-0 top-full z-20 mt-1 w-56 rounded-md border border-border bg-popover p-1.5 shadow-lg">
          {columns.map((column) => (
            <label
              key={column.key}
              className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
            >
              <input
                type="checkbox"
                checked={!hiddenKeys.has(column.key)}
                onChange={() => onToggle(column.key)}
                className="h-3.5 w-3.5 rounded border-input accent-primary"
              />
              <span className="text-foreground">{column.header}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
