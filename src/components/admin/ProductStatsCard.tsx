'use client';

import React from 'react';
import { HiEye, HiChatAlt2 } from 'react-icons/hi';

interface ProductStatsCardProps {
  productName: string;
  views: number;
  inquiries: number;
  views_trend?: number; // percentage change
  inquiries_trend?: number; // percentage change
  imageUrl?: string;
  compact?: boolean;
}

export function ProductStatsCard({ productName, views, inquiries, views_trend, inquiries_trend, imageUrl, compact = false }: ProductStatsCardProps) {
  const getTrendColor = (trend?: number) => {
    if (!trend) return 'text-admin-text-secondary';
    if (trend > 0) return 'text-admin-accent-success';
    if (trend < 0) return 'text-admin-accent-danger';
    return 'text-admin-text-secondary';
  };

  const getTrendText = (trend?: number) => {
    if (!trend) return '→';
    if (trend > 0) return `↑ +${trend}%`;
    return `↓ ${trend}%`;
  };

  if (compact) {
    return (
      <div className='bg-admin-surface border border-admin-border rounded-lg p-4 hover:shadow-md transition-shadow'>
        <h4 className='text-sm font-semibold text-admin-text-primary truncate mb-3'>{productName}</h4>

        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 text-admin-text-secondary'>
              <HiEye size={14} />
              <span className='text-xs'>Views</span>
            </div>
            <div className='flex items-center gap-2'>
              <span className='font-semibold text-admin-text-primary text-sm'>{views.toLocaleString()}</span>
              <span className={`text-xs font-medium ${getTrendColor(views_trend)}`}>{getTrendText(views_trend)}</span>
            </div>
          </div>

          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 text-admin-text-secondary'>
              <HiChatAlt2 size={14} />
              <span className='text-xs'>Inquiries</span>
            </div>
            <div className='flex items-center gap-2'>
              <span className='font-semibold text-admin-text-primary text-sm'>{inquiries.toLocaleString()}</span>
              <span className={`text-xs font-medium ${getTrendColor(inquiries_trend)}`}>{getTrendText(inquiries_trend)}</span>
            </div>
          </div>
        </div>

        {/* Engagement rate bar */}
        <div className='mt-3 pt-3 border-t border-admin-border'>
          <div className='flex items-center justify-between mb-1'>
            <span className='text-xs text-admin-text-secondary'>Engagement</span>
            <span className='text-xs font-medium text-admin-text-primary'>{views > 0 ? ((inquiries / views) * 100).toFixed(1) : 0}%</span>
          </div>
          <div className='h-1.5 bg-admin-skeleton rounded-full overflow-hidden'>
            <div
              className='h-full bg-gradient-to-r from-admin-accent-primary to-admin-accent-success rounded-full'
              style={{ width: views > 0 ? `${Math.min((inquiries / views) * 100, 100)}%` : '0%' }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='bg-admin-surface border border-admin-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow'>
      {imageUrl && (
        <div className='h-32 bg-admin-skeleton overflow-hidden'>
          <img src={imageUrl} alt={productName} className='w-full h-full object-cover' />
        </div>
      )}

      <div className='p-4'>
        <h3 className='font-semibold text-admin-text-primary mb-3 truncate'>{productName}</h3>

        <div className='grid grid-cols-2 gap-3 mb-3'>
          <div className='bg-admin-bg rounded-lg p-3'>
            <div className='flex items-center gap-2 mb-1'>
              <HiEye size={16} className='text-admin-accent-primary' />
              <span className='text-xs text-admin-text-secondary'>Views</span>
            </div>
            <p className='text-lg font-bold text-admin-text-primary'>{views.toLocaleString()}</p>
            {views_trend !== undefined && <p className={`text-xs mt-1 ${getTrendColor(views_trend)}`}>{getTrendText(views_trend)}</p>}
          </div>

          <div className='bg-admin-bg rounded-lg p-3'>
            <div className='flex items-center gap-2 mb-1'>
              <HiChatAlt2 size={16} className='text-admin-accent-success' />
              <span className='text-xs text-admin-text-secondary'>Inquiries</span>
            </div>
            <p className='text-lg font-bold text-admin-text-primary'>{inquiries.toLocaleString()}</p>
            {inquiries_trend !== undefined && <p className={`text-xs mt-1 ${getTrendColor(inquiries_trend)}`}>{getTrendText(inquiries_trend)}</p>}
          </div>
        </div>

        {/* Engagement rate bar */}
        <div>
          <div className='flex items-center justify-between mb-2'>
            <span className='text-xs font-medium text-admin-text-secondary'>Engagement Rate</span>
            <span className='text-sm font-bold text-admin-accent-primary'>{views > 0 ? ((inquiries / views) * 100).toFixed(1) : 0}%</span>
          </div>
          <div className='h-2 bg-admin-skeleton rounded-full overflow-hidden'>
            <div
              className='h-full bg-gradient-to-r from-admin-accent-primary to-admin-accent-success rounded-full'
              style={{ width: views > 0 ? `${Math.min((inquiries / views) * 100, 100)}%` : '0%' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
