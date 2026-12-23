'use client';

import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, ComposedChart } from 'recharts';

interface TrendChartProps {
  data: Array<Record<string, any>>;
  title?: string;
  xKey: string;
  yKeys: string[];
  yLabels?: Record<string, string>;
  height?: number;
  type?: 'line' | 'bar' | 'composed';
  colors?: string[];
  loading?: boolean;
}

const defaultColors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export function TrendChart({ data, title, xKey, yKeys, yLabels = {}, height = 300, type = 'line', colors = defaultColors, loading = false }: TrendChartProps) {
  if (loading) {
    return (
      <div className='bg-white border border-admin-border rounded-lg p-6'>
        <div className='h-80 bg-gradient-to-r from-admin-skeleton to-admin-skeleton-shine animate-pulse rounded' />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <div className='bg-white border border-admin-border rounded-lg p-6 flex items-center justify-center h-80 text-admin-text-secondary'>No data available</div>;
  }

  return (
    <div className='bg-white border border-admin-border rounded-lg p-6'>
      {title && <h3 className='text-lg font-semibold text-admin-text-primary mb-4'>{title}</h3>}

      <ResponsiveContainer width='100%' height={height}>
        {type === 'line' && (
          <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray='3 3' stroke='#e5e7eb' />
            <XAxis dataKey={xKey} stroke='#666666' />
            <YAxis stroke='#666666' />
            <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb' }} />
            {yKeys.map((key, i) => (
              <Line key={key} type='monotone' dataKey={key} stroke={colors[i % colors.length]} strokeWidth={2} dot={false} name={yLabels[key] || key} />
            ))}
            {yKeys.length > 1 && <Legend />}
          </LineChart>
        )}

        {type === 'bar' && (
          <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray='3 3' stroke='#e5e7eb' />
            <XAxis dataKey={xKey} stroke='#666666' />
            <YAxis stroke='#666666' />
            <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb' }} />
            {yKeys.map((key, i) => (
              <Bar key={key} dataKey={key} fill={colors[i % colors.length]} name={yLabels[key] || key} />
            ))}
            {yKeys.length > 1 && <Legend />}
          </BarChart>
        )}

        {type === 'composed' && (
          <ComposedChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray='3 3' stroke='#e5e7eb' />
            <XAxis dataKey={xKey} stroke='#666666' />
            <YAxis stroke='#666666' />
            <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb' }} />
            {yKeys.map((key, i) => {
              if (i === 0) {
                return <Bar key={key} dataKey={key} fill={colors[i % colors.length]} name={yLabels[key] || key} />;
              }
              return <Line key={key} type='monotone' dataKey={key} stroke={colors[i % colors.length]} yAxisId='right' name={yLabels[key] || key} />;
            })}
            {yKeys.length > 1 && <Legend />}
          </ComposedChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function FunnelVisualization({ stages, title }: { stages: Array<{ name: string; value: number }>; title?: string }) {
  if (!stages || stages.length === 0) {
    return <div className='text-center text-admin-text-secondary'>No data available</div>;
  }

  const maxValue = Math.max(...stages.map((s) => s.value));
  const baseWidth = 100;

  return (
    <div className='bg-white border border-admin-border rounded-lg p-6'>
      {title && <h3 className='text-lg font-semibold text-admin-text-primary mb-6'>{title}</h3>}

      <div className='space-y-4'>
        {stages.map((stage, i) => {
          const percentage = (stage.value / maxValue) * 100;
          const conversionFromPrevious = i === 0 || !stages[i - 1].value ? 0 : ((stage.value / stages[i - 1].value) * 100).toFixed(1);

          return (
            <div key={stage.name}>
              <div className='flex items-center justify-between mb-2'>
                <div className='font-semibold text-admin-text-primary'>{stage.name}</div>
                <div className='text-sm text-admin-text-secondary'>
                  <span className='font-semibold text-admin-text-primary'>{stage.value}</span>
                  {i > 0 && <span className='ml-2'>({conversionFromPrevious}% of previous)</span>}
                </div>
              </div>
              <div className='w-full bg-admin-border rounded-full h-8 overflow-hidden'>
                <div
                  className='h-full bg-gradient-to-r from-admin-accent-primary to-admin-accent-primary rounded-full transition-all duration-500 flex items-center justify-end pr-2'
                  style={{ width: `${percentage}%` }}
                >
                  {percentage > 20 && <span className='text-white text-xs font-semibold'>{percentage.toFixed(0)}%</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
