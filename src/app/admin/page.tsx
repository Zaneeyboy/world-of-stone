'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import { KPICard } from '@/components/admin/KPICard';
import { TrendChart, FunnelVisualization } from '@/components/admin/TrendChart';
import { SkeletonGrid, SkeletonChart } from '@/components/admin/SkeletonCard';
import { getDashboardMetrics, getProductTrendData, getLeadFunnelData, getRecentActivity, type DashboardMetrics } from '@/lib/dashboardMetrics';
import Link from 'next/link';
import { FollowUpsTodayCard } from '@/components/admin/FollowUpsTodayCard';
import { HiArrowRight, HiCurrencyDollar, HiUserGroup, HiClipboardList, HiTrendingUp, HiChartBar, HiPlus } from 'react-icons/hi';

const trendOf = (value?: number | null) => (value == null ? undefined : { value, direction: value >= 0 ? ('up' as const) : ('down' as const) });

export default function AdminDashboard() {
  return (
    <AdminShell title='Dashboard'>
      <DashboardContent />
    </AdminShell>
  );
}

function DashboardContent() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [trendData, setTrendData] = useState<Array<any>>([]);
  const [funnelData, setFunnelData] = useState<Array<any>>([]);
  const [recentActivity, setRecentActivity] = useState<Array<any>>([]);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [metricsData, trendsData, funnelDataLoaded, activityData] = await Promise.all([getDashboardMetrics(), getProductTrendData(), getLeadFunnelData(), getRecentActivity()]);

        setMetrics(metricsData);
        setTrendData(trendsData);
        setFunnelData(funnelDataLoaded);
        setRecentActivity(activityData);
      } catch (error) {
        const code = (error as { code?: string })?.code;
        if (code === 'permission-denied') {
          setAccessError('Your account is signed in but does not have admin permissions for dashboard data. Please ask an administrator to grant your account access.');
        } else {
          console.error('Failed to load dashboard metrics:', error);
          setAccessError('Unable to load dashboard data right now. Please refresh the page in a moment.');
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const exchangeRate = parseFloat(process.env.NEXT_PUBLIC_TTD_USD_RATE || '6.78');

  return (
    <div className='p-6 space-y-8 max-w-7xl pb-20 lg:pb-0'>
      {accessError && (
        <section className='rounded-xl border border-admin-accent-warning/40 bg-admin-accent-warning-light/40 px-4 py-3'>
          <p className='text-sm text-admin-text-primary'>{accessError}</p>
        </section>
      )}

      {!accessError && <FollowUpsTodayCard />}

      {/* KPI Cards */}
      <section>
        <h2 className='text-sm font-semibold text-admin-text-secondary mb-4 uppercase tracking-wide'>Overview</h2>

        {loading ? (
          <SkeletonGrid count={4} className='grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' />
        ) : (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            <KPICard
              title='Total Revenue'
              value={`TTD ${metrics?.revenue.currencyTTD.toLocaleString('en-US', { maximumFractionDigits: 0 }) || '0'}`}
              subtitle={`USD $${(metrics?.revenue.currencyUSD || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })} · Invoiced, not yet paid TTD ${(metrics?.invoices.invoicedUnpaidTTD || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
              trend={trendOf(metrics?.revenue.trend)}
              color='green'
              icon={<HiCurrencyDollar size={24} />}
            />

            <KPICard
              title='Active Leads'
              value={metrics?.leads.total || 0}
              subtitle={`${metrics?.leads.newCount || 0} new this week`}
              trend={trendOf(metrics?.leads.trend)}
              color='blue'
              icon={<HiUserGroup size={24} />}
            />

            <KPICard
              title='Pending Invoices'
              value={metrics?.invoices.pendingCount || 0}
              subtitle={`TTD ${(metrics?.invoices.totalValue || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
              trend={trendOf(metrics?.invoices.trend)}
              color='amber'
              icon={<HiClipboardList size={24} />}
            />

            <KPICard title='Conversion Rate' value={`${((metrics?.leads.conversionRate || 0) ?? 0).toFixed(1)}%`} subtitle={`Target: 20%`} color='purple' icon={<HiTrendingUp size={24} />} />
          </div>
        )}
      </section>

      {/* Charts */}
      <section className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        {loading ? (
          <>
            <SkeletonChart />
            <SkeletonChart />
          </>
        ) : (
          <>
            <TrendChart
              data={trendData}
              title='Product Views & Inquiries (Last 7 Days)'
              xKey='date'
              yKeys={['views', 'inquiries']}
              yLabels={{ views: 'Views', inquiries: 'Inquiries' }}
              type='line'
              colors={['#6366f1', '#10b981']}
              height={300}
            />

            <FunnelVisualization stages={funnelData} title='Lead Conversion Funnel' />
          </>
        )}
      </section>

      {/* Product Performance & Recent Activity */}
      <section className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Top Products */}
        <div className='lg:col-span-2 bg-admin-surface border border-admin-border rounded-lg p-6'>
          <div className='flex items-center justify-between mb-4'>
            <h3 className='text-lg font-semibold text-admin-text-primary'>Top Products</h3>
            <Link href='/admin/products' className='text-xs text-admin-accent-primary hover:underline flex items-center gap-1'>
              View All <HiArrowRight size={12} />
            </Link>
          </div>

          {loading ? (
            <div className='space-y-3'>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className='h-12 bg-admin-skeleton rounded animate-pulse' />
              ))}
            </div>
          ) : (
            <div className='space-y-3'>
              <div className='flex items-center justify-between p-3 bg-admin-bg rounded border border-admin-border'>
                <div>
                  <p className='font-semibold text-admin-text-primary text-sm'>{metrics?.products.mostViewedName}</p>
                  <p className='text-xs text-admin-text-secondary'>Most Viewed</p>
                </div>
                <p className='text-lg font-bold text-admin-accent-primary'>{metrics?.products.mostViewedCount}</p>
              </div>

              <div className='flex items-center justify-between p-3 bg-admin-bg rounded border border-admin-border'>
                <div>
                  <p className='font-semibold text-admin-text-primary text-sm'>{metrics?.products.highestInterestName}</p>
                  <p className='text-xs text-admin-text-secondary'>Highest Interest</p>
                </div>
                <p className='text-lg font-bold text-admin-accent-success'>{metrics?.products.highestInterestCount}</p>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className='bg-admin-surface border border-admin-border rounded-lg p-6'>
          <h3 className='text-lg font-semibold text-admin-text-primary mb-4'>Quick Actions</h3>

          <div className='space-y-3'>
            <Link
              href='/admin/leads'
              className='flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary/90 text-sm font-medium transition-all duration-200 hover:shadow-md'
            >
              <HiPlus size={18} />
              New Lead
            </Link>

            <Link
              href='/admin/invoices'
              className='flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-admin-accent-success text-white rounded-lg hover:bg-admin-accent-success/90 text-sm font-medium transition-all duration-200 hover:shadow-md'
            >
              <HiPlus size={18} />
              New Invoice
            </Link>

            <Link
              href='/admin/products'
              className='flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-admin-accent-warning text-white rounded-lg hover:bg-admin-accent-warning/90 text-sm font-medium transition-all duration-200 hover:shadow-md'
            >
              <HiPlus size={18} />
              New Product
            </Link>

            <Link
              href='/admin/reports'
              className='flex items-center justify-center gap-2 w-full px-4 py-2.5 border border-admin-accent-primary text-admin-accent-primary rounded-lg hover:bg-admin-accent-primary/10 text-sm font-medium transition-all duration-200'
            >
              <HiChartBar size={18} />
              View Reports
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Activity */}
      <section className='bg-admin-surface border border-admin-border rounded-lg p-6'>
        <h3 className='text-lg font-semibold text-admin-text-primary mb-4'>Recent Activity</h3>

        {loading ? (
          <div className='space-y-3'>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className='h-16 bg-admin-skeleton rounded animate-pulse' />
            ))}
          </div>
        ) : recentActivity && recentActivity.length > 0 ? (
          <div className='space-y-4'>
            {recentActivity.map((activity, i) => (
              <div key={i} className='flex items-start gap-3 pb-4 border-b border-admin-border last:border-0'>
                <div className='flex-1'>
                  <p className='text-sm text-admin-text-primary'>{activity.message}</p>
                  <p className='text-xs text-admin-text-secondary mt-1'>{activity.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className='text-sm text-admin-text-secondary text-center py-6'>No recent activity</p>
        )}
      </section>
    </div>
  );
}
