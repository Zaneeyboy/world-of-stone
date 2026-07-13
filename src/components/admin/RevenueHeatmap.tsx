'use client';

import React from 'react';

interface HeatmapCell {
  product: string;
  date: string;
  value: number;
  revenue: number;
}

interface RevenueHeatmapProps {
  data: HeatmapCell[];
  title?: string;
  height?: number;
}

export function RevenueHeatmap({ data, title = 'Revenue by Product Over Time', height = 400 }: RevenueHeatmapProps) {
  if (!data || data.length === 0) {
    return <div className='bg-admin-surface border border-admin-border rounded-lg p-6 flex items-center justify-center h-80 text-admin-text-secondary'>No data available</div>;
  }

  // Group data by product
  const products = Array.from(new Set(data.map((d) => d.product)));
  const dates = Array.from(new Set(data.map((d) => d.date))).sort();

  // Find max value for color scaling
  const maxValue = Math.max(...data.map((d) => d.value || 0));
  const minValue = Math.min(...data.map((d) => d.value || 0));

  // Generate color based on value (green gradient)
  const getColor = (value: number) => {
    if (value === 0) return 'bg-admin-skeleton';
    const normalized = (value - minValue) / (maxValue - minValue || 1);
    if (normalized < 0.25) return 'bg-emerald-100';
    if (normalized < 0.5) return 'bg-emerald-300';
    if (normalized < 0.75) return 'bg-emerald-500';
    return 'bg-emerald-700';
  };

  const getTextColor = (value: number) => {
    const normalized = (value - minValue) / (maxValue - minValue || 1);
    return normalized > 0.5 ? 'text-white' : 'text-admin-text-primary';
  };

  const getCellData = (product: string, date: string) => {
    return data.find((d) => d.product === product && d.date === date);
  };

  return (
    <div className='bg-admin-surface border border-admin-border rounded-lg p-6'>
      {title && <h3 className='text-lg font-semibold text-admin-text-primary mb-6'>{title}</h3>}

      {/* Legend */}
      <div className='mb-6 flex items-center gap-3 flex-wrap'>
        <span className='text-xs text-admin-text-secondary font-medium'>Low</span>
        <div className='flex gap-1'>
          {[0, 0.25, 0.5, 0.75, 1].map((val) => (
            <div
              key={val}
              className={`w-6 h-6 rounded ${val === 0 ? 'bg-admin-skeleton' : val < 0.25 ? 'bg-emerald-100' : val < 0.5 ? 'bg-emerald-300' : val < 0.75 ? 'bg-emerald-500' : 'bg-emerald-700'}`}
            />
          ))}
        </div>
        <span className='text-xs text-admin-text-secondary font-medium'>High</span>
      </div>

      {/* Heatmap grid */}
      <div className='overflow-x-auto'>
        <div className='inline-block min-w-full'>
          {/* Header row (dates) */}
          <div className='flex'>
            <div className='w-32 flex-shrink-0' />
            {dates.map((date) => (
              <div key={date} className='w-24 flex-shrink-0 text-center'>
                <p className='text-xs font-medium text-admin-text-secondary truncate'>{date}</p>
              </div>
            ))}
          </div>

          {/* Data rows (products) */}
          {products.map((product) => (
            <div key={product} className='flex border-t border-admin-border'>
              <div className='w-32 flex-shrink-0 p-3 bg-admin-bg'>
                <p className='text-xs font-medium text-admin-text-primary truncate'>{product}</p>
              </div>
              {dates.map((date) => {
                const cell = getCellData(product, date);
                return (
                  <div key={`${product}-${date}`} className='w-24 flex-shrink-0 p-2'>
                    <div
                      className={`${getColor(cell?.value || 0)} rounded p-2 h-12 flex flex-col items-center justify-center transition-all hover:shadow-md cursor-help`}
                      title={`${product} - ${date}: TTD $${cell?.revenue.toLocaleString() || '0'}`}
                    >
                      {cell && cell.value > 0 && (
                        <>
                          <p className={`text-xs font-bold ${getTextColor(cell.value)}`}>{cell.value}</p>
                          <p className={`text-xs ${getTextColor(cell.value)} opacity-75`}>TTD ${(cell.revenue / 1000).toFixed(0)}k</p>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
