'use client';

import React from 'react';
import { HiCheckCircle, HiExclamation, HiClipboardList, HiXCircle } from 'react-icons/hi';

interface InvoiceStatusData {
  draft: number;
  issued: number;
  paid: number;
  overdue: number;
  partial: number;
  cancelled: number;
}

interface InvoiceStatusVisualizationProps {
  data: InvoiceStatusData;
  title?: string;
  compact?: boolean;
}

export function InvoiceStatusVisualization({ data, title = 'Invoice Status Breakdown', compact = false }: InvoiceStatusVisualizationProps) {
  const total = data.draft + data.issued + data.paid + data.overdue + data.partial + data.cancelled;
  const paid_percentage = total > 0 ? (data.paid / total) * 100 : 0;
  const partial_percentage = total > 0 ? (data.partial / total) * 100 : 0;
  const issued_percentage = total > 0 ? (data.issued / total) * 100 : 0;
  const overdue_percentage = total > 0 ? (data.overdue / total) * 100 : 0;
  const draft_percentage = total > 0 ? (data.draft / total) * 100 : 0;
  const cancelled_percentage = total > 0 ? (data.cancelled / total) * 100 : 0;

  if (compact) {
    return (
      <div className='bg-admin-surface border border-admin-border rounded-lg p-4'>
        <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>{title}</h3>

        {/* Stacked horizontal bar */}
        <div className='mb-4'>
          <div className='h-6 bg-admin-skeleton rounded-full overflow-hidden flex'>
            {data.paid > 0 && <div className='bg-admin-accent-success flex-none' style={{ width: `${paid_percentage}%` }} title={`Paid: ${data.paid}`} />}
            {data.partial > 0 && <div className='bg-admin-accent-warning flex-none' style={{ width: `${partial_percentage}%` }} title={`Partial: ${data.partial}`} />}
            {data.issued > 0 && <div className='bg-admin-accent-primary flex-none' style={{ width: `${issued_percentage}%` }} title={`Issued: ${data.issued}`} />}
            {data.overdue > 0 && <div className='bg-admin-accent-danger flex-none' style={{ width: `${overdue_percentage}%` }} title={`Overdue: ${data.overdue}`} />}
            {data.draft > 0 && <div className='bg-admin-text-secondary/30 flex-none' style={{ width: `${draft_percentage}%` }} title={`Draft: ${data.draft}`} />}
          </div>
        </div>

        {/* Mini legend */}
        <div className='grid grid-cols-2 gap-2 text-xs'>
          {data.paid > 0 && (
            <div className='flex items-center gap-2'>
              <div className='w-2 h-2 bg-admin-accent-success rounded-full' />
              <span className='text-admin-text-secondary'>Paid: {data.paid}</span>
            </div>
          )}
          {data.partial > 0 && (
            <div className='flex items-center gap-2'>
              <div className='w-2 h-2 bg-admin-accent-warning rounded-full' />
              <span className='text-admin-text-secondary'>Partial: {data.partial}</span>
            </div>
          )}
          {data.issued > 0 && (
            <div className='flex items-center gap-2'>
              <div className='w-2 h-2 bg-admin-accent-primary rounded-full' />
              <span className='text-admin-text-secondary'>Issued: {data.issued}</span>
            </div>
          )}
          {data.overdue > 0 && (
            <div className='flex items-center gap-2'>
              <div className='w-2 h-2 bg-admin-accent-danger rounded-full' />
              <span className='text-admin-text-secondary'>Overdue: {data.overdue}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className='bg-admin-surface border border-admin-border rounded-lg p-6'>
      <h3 className='text-lg font-semibold text-admin-text-primary mb-6'>{title}</h3>

      {/* Stacked horizontal bar */}
      <div className='mb-6'>
        <div className='h-8 bg-admin-skeleton rounded-lg overflow-hidden flex'>
          {data.paid > 0 && <div className='bg-admin-accent-success flex-none' style={{ width: `${paid_percentage}%` }} title={`Paid: ${data.paid}`} />}
          {data.partial > 0 && <div className='bg-admin-accent-warning flex-none' style={{ width: `${partial_percentage}%` }} title={`Partial: ${data.partial}`} />}
          {data.issued > 0 && <div className='bg-admin-accent-primary flex-none' style={{ width: `${issued_percentage}%` }} title={`Issued: ${data.issued}`} />}
          {data.overdue > 0 && <div className='bg-admin-accent-danger flex-none' style={{ width: `${overdue_percentage}%` }} title={`Overdue: ${data.overdue}`} />}
          {data.draft > 0 && <div className='bg-admin-text-secondary/30 flex-none' style={{ width: `${draft_percentage}%` }} title={`Draft: ${data.draft}`} />}
          {data.cancelled > 0 && <div className='bg-gray-400 flex-none' style={{ width: `${cancelled_percentage}%` }} title={`Cancelled: ${data.cancelled}`} />}
        </div>
      </div>

      {/* Detailed breakdown grid */}
      <div className='grid grid-cols-2 sm:grid-cols-3 gap-4'>
        {[
          { label: 'Paid', value: data.paid, icon: <HiCheckCircle size={18} />, color: 'text-admin-accent-success bg-admin-accent-success/10' },
          { label: 'Partial', value: data.partial, icon: <HiExclamation size={18} />, color: 'text-admin-accent-warning bg-admin-accent-warning/10' },
          { label: 'Issued', value: data.issued, icon: <HiClipboardList size={18} />, color: 'text-admin-accent-primary bg-admin-accent-primary/10' },
          { label: 'Overdue', value: data.overdue, icon: <HiXCircle size={18} />, color: 'text-admin-accent-danger bg-admin-accent-danger/10' },
          { label: 'Draft', value: data.draft, icon: <span className='text-sm'>📝</span>, color: 'text-admin-text-secondary bg-admin-text-secondary/10' },
          { label: 'Cancelled', value: data.cancelled, icon: <HiXCircle size={18} />, color: 'text-gray-600 bg-gray-100' },
        ].map((status) => (
          <div key={status.label} className={`rounded-lg p-4 ${status.color}`}>
            <div className='flex items-center gap-2 mb-1'>
              {status.icon}
              <span className='text-xs font-medium'>{status.label}</span>
            </div>
            <p className='text-2xl font-bold'>{status.value}</p>
            <p className='text-xs mt-1 opacity-75'>{total > 0 ? ((status.value / total) * 100).toFixed(1) : 0}%</p>
          </div>
        ))}
      </div>

      {/* Summary stats */}
      <div className='mt-6 pt-6 border-t border-admin-border'>
        <div className='grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm'>
          <div>
            <p className='text-admin-text-secondary mb-1'>Total Invoices</p>
            <p className='text-2xl font-bold text-admin-text-primary'>{total}</p>
          </div>
          <div>
            <p className='text-admin-text-secondary mb-1'>Paid %</p>
            <p className='text-2xl font-bold text-admin-accent-success'>{((data.paid / total) * 100).toFixed(1)}%</p>
          </div>
          <div>
            <p className='text-admin-text-secondary mb-1'>Overdue</p>
            <p className='text-2xl font-bold text-admin-accent-danger'>{data.overdue}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
