'use client';

import React from 'react';

interface SkeletonCardProps {
  className?: string;
  height?: string;
  count?: number;
  variant?: 'card' | 'text' | 'chart';
}

export function SkeletonCard({ className = '', height = 'h-32', variant = 'card' }: SkeletonCardProps) {
  return <div className={`${height} ${className} bg-gradient-to-r from-admin-skeleton to-admin-skeleton-shine animate-pulse rounded-lg`} />;
}

export function SkeletonText({ count = 3, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`h-4 bg-gradient-to-r from-admin-skeleton to-admin-skeleton-shine animate-pulse rounded ${i === count - 1 ? 'w-4/5' : 'w-full'}`} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className='space-y-3'>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className='flex gap-4 p-4 bg-white border border-admin-border rounded-lg'>
          {Array.from({ length: columns }).map((_, j) => (
            <div key={j} className={`h-4 bg-gradient-to-r from-admin-skeleton to-admin-skeleton-shine animate-pulse rounded ${j === 0 ? 'w-1/4' : 'flex-1'}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Full-page table skeleton that mirrors the AdminDataTable layout:
 * search bar → column headers → N data rows → pagination bar.
 */
export function AdminTableSkeleton({ rows = 7, columns = 5 }: { rows?: number; columns?: number }) {
  const pulse = 'bg-gradient-to-r from-admin-skeleton to-admin-skeleton-shine animate-pulse rounded';
  return (
    <div className='space-y-4'>
      {/* Search bar skeleton */}
      <div className={`h-10 ${pulse} max-w-sm`} />

      {/* Table skeleton */}
      <div className='border border-admin-border-subtle rounded-xl overflow-hidden'>
        {/* Header row */}
        <div className='flex items-center gap-6 px-6 py-3 bg-admin-surface-2 border-b border-admin-border-subtle'>
          {Array.from({ length: columns }).map((_, j) => (
            <div key={j} className={`h-3 ${pulse} ${j === 0 ? 'w-20' : j === columns - 1 ? 'w-16' : 'flex-1'}`} />
          ))}
        </div>

        {/* Data rows */}
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className='flex items-center gap-6 px-6 py-4 border-b border-admin-border-subtle last:border-0' style={{ animationDelay: `${i * 60}ms` }}>
            {Array.from({ length: columns }).map((_, j) => (
              <div
                key={j}
                className={`h-4 ${pulse} ${j === 0 ? 'w-28' : j === 1 ? 'flex-1 max-w-[160px]' : j === columns - 1 ? 'w-20' : 'flex-1'}`}
                style={{ animationDelay: `${i * 60 + j * 20}ms` }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Pagination skeleton */}
      <div className='flex items-center justify-between px-4 py-3 bg-admin-surface border border-admin-border-subtle rounded-lg'>
        <div className={`h-4 w-44 ${pulse}`} />
        <div className='flex items-center gap-1'>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`w-8 h-8 ${pulse} rounded-lg`} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkeletonChart({ height = 'h-80' }: { height?: string }) {
  return (
    <div className={`${height} bg-white border border-admin-border rounded-lg p-4`}>
      <div className={`h-full bg-gradient-to-r from-admin-skeleton to-admin-skeleton-shine animate-pulse rounded`} />
    </div>
  );
}

export function SkeletonGrid({ count = 4, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`grid gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} height='h-40' />
      ))}
    </div>
  );
}
