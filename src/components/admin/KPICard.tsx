'use client';

import React from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    direction: 'up' | 'down' | 'neutral';
  };
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'amber' | 'purple' | 'red';
  loading?: boolean;
}

const colorMap = {
  blue: { bg: 'bg-admin-accent-info-light', border: 'border-admin-accent-info', text: 'text-admin-accent-info', accent: 'var(--admin-accent-info)' },
  green: { bg: 'bg-admin-accent-success-light', border: 'border-admin-accent-success', text: 'text-admin-accent-success', accent: 'var(--admin-accent-success)' },
  amber: { bg: 'bg-admin-accent-warning-light', border: 'border-admin-accent-warning', text: 'text-admin-accent-warning', accent: 'var(--admin-accent-warning)' },
  purple: { bg: 'bg-admin-accent-primary-light', border: 'border-admin-accent-primary', text: 'text-admin-accent-primary', accent: 'var(--admin-accent-primary)' },
  red: { bg: 'bg-admin-accent-danger-light', border: 'border-admin-accent-danger', text: 'text-admin-accent-danger', accent: 'var(--admin-accent-danger)' },
};

const trendMap = {
  up: '↑',
  down: '↓',
  neutral: '→',
};

export function KPICard({ title, value, subtitle, trend, icon, color = 'blue', loading = false }: KPICardProps) {
  const colors = colorMap[color];

  if (loading) {
    return (
      <div className={`${colors.bg} border ${colors.border} rounded-lg p-6 animate-pulse`}>
        <div className='h-4 w-24 bg-admin-skeleton rounded mb-2' />
        <div className='h-8 w-32 bg-admin-skeleton rounded' />
      </div>
    );
  }

  return (
    <div className={`${colors.bg} border-2 ${colors.border} rounded-lg p-6 transition-all duration-200 hover:shadow-admin-md hover:scale-105`}>
      <div className='flex items-start justify-between'>
        <div className='flex-1'>
          <p className='text-xs font-semibold text-admin-text-secondary uppercase tracking-wide mb-1'>{title}</p>
          <p className='text-3xl font-bold text-admin-text-primary'>{value}</p>
          {subtitle && <p className='text-xs text-admin-text-secondary mt-2'>{subtitle}</p>}
        </div>
        {icon && <div className={`text-3xl ${colors.text} opacity-50`}>{icon}</div>}
      </div>

      {trend && (
        <div
          className={`mt-4 text-sm font-semibold flex items-center gap-1 ${trend.direction === 'up' ? 'text-admin-accent-success' : trend.direction === 'down' ? 'text-admin-accent-danger' : 'text-admin-text-secondary'}`}
        >
          <span>{trendMap[trend.direction]}</span>
          <span>{Math.abs(trend.value).toFixed(1)}%</span>
          <span className='text-xs text-admin-text-secondary'>vs last month</span>
        </div>
      )}
    </div>
  );
}
