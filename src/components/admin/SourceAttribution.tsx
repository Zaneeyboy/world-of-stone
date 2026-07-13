'use client';

import React from 'react';
import { HiArrowRight } from 'react-icons/hi';

interface SourceData {
  source: string;
  totalLeads: number;
  converted: number;
  revenue: number;
}

interface SourceAttributionProps {
  data: SourceData[];
  title?: string;
}

export function SourceAttribution({ data, title = 'Lead Source Attribution' }: SourceAttributionProps) {
  if (!data || data.length === 0) {
    return <div className='bg-admin-surface border border-admin-border rounded-lg p-6 flex items-center justify-center h-80 text-admin-text-secondary'>No data available</div>;
  }

  // Sort by revenue descending
  const sorted = [...data].sort((a, b) => b.revenue - a.revenue);
  const totalRevenue = sorted.reduce((sum, s) => sum + s.revenue, 0);
  const totalLeads = sorted.reduce((sum, s) => sum + s.totalLeads, 0);
  const totalConverted = sorted.reduce((sum, s) => sum + s.converted, 0);

  const getConversionRate = (source: SourceData) => {
    return source.totalLeads > 0 ? ((source.converted / source.totalLeads) * 100).toFixed(1) : '0';
  };

  const getRevenuePerLead = (source: SourceData) => {
    return source.totalLeads > 0 ? (source.revenue / source.totalLeads).toFixed(0) : '0';
  };

  const getSourceIcon = (source: string) => {
    const icons: Record<string, string> = {
      'product-page': '📄',
      'quote-form': '📋',
      'contact-form': '✉️',
      whatsapp: '💬',
      'website-interaction': '🌐',
    };
    return icons[source] || '🔗';
  };

  return (
    <div className='bg-admin-surface border border-admin-border rounded-lg p-6'>
      <h3 className='text-lg font-semibold text-admin-text-primary mb-6'>{title}</h3>

      {/* Summary stats */}
      <div className='grid grid-cols-3 gap-4 mb-6'>
        <div className='bg-admin-bg rounded-lg p-4'>
          <p className='text-xs text-admin-text-secondary mb-1'>Total Leads</p>
          <p className='text-2xl font-bold text-admin-text-primary'>{totalLeads}</p>
          <p className='text-xs text-admin-text-secondary mt-1'>from all sources</p>
        </div>
        <div className='bg-admin-bg rounded-lg p-4'>
          <p className='text-xs text-admin-text-secondary mb-1'>Converted</p>
          <p className='text-2xl font-bold text-admin-accent-success'>{totalConverted}</p>
          <p className='text-xs text-admin-accent-success mt-1'>{totalLeads > 0 ? ((totalConverted / totalLeads) * 100).toFixed(1) : 0}% rate</p>
        </div>
        <div className='bg-admin-bg rounded-lg p-4'>
          <p className='text-xs text-admin-text-secondary mb-1'>Total Revenue</p>
          <p className='text-2xl font-bold text-admin-accent-primary'>TTD {(totalRevenue / 1000).toFixed(0)}k</p>
          <p className='text-xs text-admin-text-secondary mt-1'>attributed</p>
        </div>
      </div>

      {/* Source breakdown */}
      <div className='space-y-4'>
        {sorted.map((source, idx) => {
          const revenuePercent = totalRevenue > 0 ? ((source.revenue / totalRevenue) * 100).toFixed(1) : 0;
          const conversionRate = getConversionRate(source);
          const revenuePerLead = getRevenuePerLead(source);

          return (
            <div key={source.source} className='border border-admin-border rounded-lg p-4 hover:bg-admin-bg/50 transition-colors'>
              <div className='flex items-start justify-between mb-3'>
                <div className='flex items-center gap-3'>
                  <span className='text-2xl'>{getSourceIcon(source.source)}</span>
                  <div>
                    <p className='font-semibold text-admin-text-primary capitalize'>{source.source.replace('-', ' ')}</p>
                    <p className='text-xs text-admin-text-secondary'>Rank #{idx + 1} by revenue</p>
                  </div>
                </div>
                <div className='text-right'>
                  <p className='text-lg font-bold text-admin-accent-primary'>TTD ${source.revenue.toLocaleString()}</p>
                  <p className='text-xs text-admin-text-secondary'>{revenuePercent}% of total</p>
                </div>
              </div>

              {/* Metrics grid */}
              <div className='grid grid-cols-4 gap-3'>
                <div className='bg-admin-surface rounded p-3'>
                  <p className='text-xs text-admin-text-secondary mb-1'>Leads</p>
                  <p className='text-lg font-bold text-admin-text-primary'>{source.totalLeads}</p>
                </div>
                <div className='bg-admin-surface rounded p-3'>
                  <p className='text-xs text-admin-text-secondary mb-1'>Converted</p>
                  <p className='text-lg font-bold text-admin-accent-success'>{source.converted}</p>
                </div>
                <div className='bg-admin-surface rounded p-3'>
                  <p className='text-xs text-admin-text-secondary mb-1'>Conv. Rate</p>
                  <p className='text-lg font-bold text-admin-accent-primary'>{conversionRate}%</p>
                </div>
                <div className='bg-admin-surface rounded p-3'>
                  <p className='text-xs text-admin-text-secondary mb-1'>Per Lead</p>
                  <p className='text-lg font-bold text-admin-text-primary'>TTD {revenuePerLead}</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className='mt-3'>
                <div className='h-2 bg-admin-skeleton rounded-full overflow-hidden'>
                  <div className='h-full bg-gradient-to-r from-admin-accent-primary to-admin-accent-success rounded-full' style={{ width: `${revenuePercent}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
