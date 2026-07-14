'use client';

import React, { useMemo, useState } from 'react';
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, ColumnDef, SortingState, ColumnFiltersState, flexRender } from '@tanstack/react-table';
import { HiChevronUp, HiChevronDown, HiChevronLeft, HiChevronRight } from 'react-icons/hi';

interface AdminDataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  searchColumn?: string;
  searchPlaceholder?: string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
}

export function AdminDataTable<T>({ columns, data, searchColumn, searchPlaceholder = 'Search…', pageSize = 10, onRowClick, emptyState }: AdminDataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const table = useReactTable({
    data,
    columns,
    initialState: {
      pagination: { pageSize },
    },
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: (row, columnId, filterValue) => {
      // Always search all accessible columns — row passes if ANY column matches
      const value = row.getValue(columnId);
      if (typeof value === 'string') {
        return value.toLowerCase().includes(filterValue.toLowerCase());
      }
      if (typeof value === 'number') {
        return value.toString().includes(filterValue);
      }
      return false;
    },
  });

  const { getHeaderGroups, getRowModel } = table;
  const pageCount = table.getPageCount();
  const currentPage = table.getState().pagination.pageIndex;

  return (
    <div className='space-y-4'>
      {/* Search Input — always visible */}
      <div className='admin-search-wrapper'>
        <svg className='admin-search-icon' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
          <circle cx='11' cy='11' r='8'></circle>
          <path d='m21 21-4.35-4.35'></path>
        </svg>
        <input type='text' placeholder={searchPlaceholder} value={globalFilter ?? ''} onChange={(e) => setGlobalFilter(e.target.value)} className='admin-input-search w-full' />
      </div>

      {/* Table */}
      <div className='border border-admin-border-subtle rounded-xl overflow-visible'>
        <div className='overflow-x-auto rounded-xl overflow-y-visible'>
          <table className='w-full text-sm'>
            <thead>
              {getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className='bg-admin-surface-2 border-b border-admin-border-subtle'>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className={`px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-admin-text-secondary ${
                        header.column.getCanSort() ? 'cursor-pointer hover:bg-admin-surface-3 select-none transition-colors' : ''
                      }`}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <div className='flex items-center gap-2'>
                        {header.isPlaceholder ? null : (
                          <>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {header.column.getCanSort() && (
                              <span className='text-admin-text-muted'>
                                {header.column.getIsSorted() === 'desc' ? (
                                  <HiChevronDown size={14} />
                                ) : header.column.getIsSorted() === 'asc' ? (
                                  <HiChevronUp size={14} />
                                ) : (
                                  <span className='text-xs'>↕</span>
                                )}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className='divide-y divide-admin-border-subtle'>
              {getRowModel().rows.length > 0 ? (
                getRowModel().rows.map((row) => (
                  <tr key={row.id} className={`hover:bg-admin-surface-hover transition-colors ${onRowClick ? 'cursor-pointer' : ''}`} onClick={() => onRowClick?.(row.original)}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className='px-6 py-4'>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className='px-8 py-12 text-center'>
                    {emptyState ?? <span className='text-admin-text-muted text-sm'>No records found.</span>}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className='flex items-center justify-between px-4 py-3 bg-admin-surface border border-admin-border-subtle rounded-lg'>
        <div className='text-sm text-admin-text-secondary'>
          Page {currentPage + 1} of {pageCount || 1} • {table.getFilteredRowModel().rows.length} total records
        </div>
        <div className='flex items-center gap-2'>
          <button
            onClick={() => table.firstPage()}
            disabled={!table.getCanPreviousPage()}
            className='p-2 hover:bg-admin-surface-2 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors'
            title='First page'
          >
            <span className='text-admin-text-secondary font-bold text-lg'>⟨⟨</span>
          </button>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className='p-2 hover:bg-admin-surface-2 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors'
            title='Previous page'
          >
            <HiChevronLeft size={16} className='text-admin-text-secondary' />
          </button>

          {/* Page numbers — sliding window, always up to 5 buttons */}
          <div className='flex items-center gap-1'>
            {(() => {
              const WINDOW = 5;
              const half = Math.floor(WINDOW / 2);
              let start = Math.max(0, Math.min(currentPage - half, pageCount - WINDOW));
              if (start < 0) start = 0;
              const end = Math.min(pageCount - 1, start + WINDOW - 1);
              return Array.from({ length: end - start + 1 }, (_, i) => start + i).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => table.setPageIndex(pageNum)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    pageNum === currentPage ? 'bg-admin-accent-primary text-white' : 'hover:bg-admin-surface-2 text-admin-text-secondary'
                  }`}
                >
                  {pageNum + 1}
                </button>
              ));
            })()}
          </div>

          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className='p-2 hover:bg-admin-surface-2 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors'
            title='Next page'
          >
            <HiChevronRight size={16} className='text-admin-text-secondary' />
          </button>
          <button
            onClick={() => table.lastPage()}
            disabled={!table.getCanNextPage()}
            className='p-2 hover:bg-admin-surface-2 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors'
            title='Last page'
          >
            <span className='text-admin-text-secondary font-bold text-lg'>⟩⟩</span>
          </button>
        </div>
      </div>
    </div>
  );
}
