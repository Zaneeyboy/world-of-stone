'use client';

import { useEffect, useState, useCallback } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import { getAllProductsAdmin, getJobs, getClients, getRevenueByMonth, getJobStats, getAllBlogPostsAdmin, getBlogViewStats, getWebVitalsSummary } from '@/lib/firestore';
import type { RevenueMonth } from '@/lib/firestore';
import type { Product, Job, Client } from '@/types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { HiDownload, HiRefresh } from 'react-icons/hi';

// ─── CSV helpers ──────────────────────────────────────────────────────────────

function downloadCSV(filename: string, rows: string[][]): void {
  const content = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportJobsCSV(jobs: Job[]) {
  const header = ['Job #', 'Client Name', 'Phone', 'Email', 'Address', 'Title', 'Status', 'Total (TTD)', 'Invoice #', 'Created'];
  const rows = jobs.map((j) => [
    j.jobNumber,
    j.clientName,
    j.clientPhone,
    j.clientEmail ?? '',
    j.clientAddress ?? '',
    j.title,
    j.status,
    j.totalAmountTTD.toFixed(2),
    j.invoiceNumber ?? '',
    new Date(j.createdAt).toLocaleDateString('en-TT'),
  ]);
  downloadCSV(`jobs-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
}

function exportProductsCSV(products: Product[]) {
  const header = ['Name', 'Material', 'Color', 'Price/SqFt (TTD)', 'Price/Sheet (TTD)', 'Availability', 'Views', 'Inquiries', 'Featured', 'Hidden'];
  const rows = products.map((p) => [
    p.name,
    p.materialType,
    p.color,
    p.pricePerSqFt?.toFixed(2) ?? '',
    p.pricePerSheet?.toFixed(2) ?? '',
    p.availability,
    String(p.viewCount),
    String(p.inquiryCount),
    p.featured ? 'Yes' : 'No',
    p.hidden ? 'Yes' : 'No',
  ]);
  downloadCSV(`products-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
}

function exportClientsCSV(clients: Client[]) {
  const header = ['Name', 'Phone', 'Email', 'Address', 'Notes', 'Created'];
  const rows = clients.map((c) => [c.name, c.phone, c.email ?? '', c.address ?? '', c.notes ?? '', new Date(c.createdAt).toLocaleDateString('en-TT')]);
  downloadCSV(`clients-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
}

// ─── Component ────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  quote: 'Quote',
  accepted: 'Accepted',
  in_progress: 'In Progress',
  completed: 'Completed',
  invoiced: 'Invoiced',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

const TTD_USD = Number(process.env.NEXT_PUBLIC_TTD_USD_RATE ?? '6.78');

export default function AdminReportsPage() {
  return (
    <AdminShell title='Reports'>
      <ReportsContent />
    </AdminShell>
  );
}

function ReportsContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [revenueData, setRevenueData] = useState<RevenueMonth[]>([]);
  const [jobStats, setJobStats] = useState<{ byStatus: Partial<Record<string, number>>; totalRevenueTTD: number; pipelineValueTTD: number; invoicedUnpaidTTD: number } | null>(null);
  const [blogStats, setBlogStats] = useState<{ totalViews: number; topPosts: Array<{ title: string; views: number }> }>({ totalViews: 0, topPosts: [] });
  const [webVitals, setWebVitals] = useState<{
    totalEvents: number;
    byMetric: Record<string, { good: number; needsImprovement: number; poor: number; avgValue: number }>;
    byPage: Record<string, { total: number; poor: number }>;
  }>({ totalEvents: 0, byMetric: {}, byPage: {} });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, j, c, rev, stats, blogPosts, blogViews, vitals] = await Promise.all([
        getAllProductsAdmin(),
        getJobs(),
        getClients(),
        getRevenueByMonth(6),
        getJobStats(),
        getAllBlogPostsAdmin(),
        // Extras: if one can't load, the rest of the report still shows.
        getBlogViewStats().catch(() => ({ totalViews: 0, byPostId: {} as Record<string, number> })),
        getWebVitalsSummary(7).catch(() => ({ totalEvents: 0, byMetric: {}, byPage: {} })),
      ]);
      setProducts(p);
      setJobs(j);
      setClients(c);
      setRevenueData(rev);
      setJobStats(stats);

      const topPosts = blogPosts
        .map((post) => ({ title: post.title, views: blogViews.byPostId[post.id] ?? 0 }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 5);
      setBlogStats({ totalViews: blogViews.totalViews, topPosts });
      setWebVitals(vitals);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refreshReports = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const topProducts = [...products].sort((a, b) => b.viewCount - a.viewCount).slice(0, 10);
  const metricRows = Object.entries(webVitals.byMetric).sort((a, b) => b[1].poor - a[1].poor);
  const pageRows = Object.entries(webVitals.byPage)
    .sort((a, b) => b[1].poor - a[1].poor || b[1].total - a[1].total)
    .slice(0, 8);

  const paidRevenue = jobStats?.totalRevenueTTD ?? 0;
  const pipeline = jobStats?.pipelineValueTTD ?? 0;
  const unpaidInvoiced = jobStats?.invoicedUnpaidTTD ?? 0;
  const acceptedPlusJobs = jobs.filter((job) => ['accepted', 'in_progress', 'completed', 'invoiced', 'paid'].includes(job.status));

  return (
    <div className='p-6 space-y-8'>
      <div className='flex justify-end'>
        <button
          onClick={() => void refreshReports()}
          disabled={loading || refreshing}
          className='inline-flex items-center gap-2 px-4 py-2 border border-admin-border-subtle text-admin-text-secondary hover:border-admin-accent-primary hover:text-admin-accent-primary text-sm rounded transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
        >
          <HiRefresh size={15} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {loading ? (
        <div className='flex items-center justify-center py-20'>
          <div className='w-6 h-6 border-2 border-admin-accent-primary border-t-transparent rounded-full animate-spin' />
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
            {[
              { label: 'Revenue (TTD)', value: `$${paidRevenue.toLocaleString('en-TT', { minimumFractionDigits: 2 })}` },
              { label: 'Revenue (USD)', value: `$${(paidRevenue / TTD_USD).toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
              { label: 'Invoiced, not yet paid', value: `$${unpaidInvoiced.toLocaleString('en-TT', { minimumFractionDigits: 2 })}` },
              { label: 'Pipeline (TTD)', value: `$${pipeline.toLocaleString('en-TT', { minimumFractionDigits: 2 })}` },
              { label: 'Total Jobs', value: acceptedPlusJobs.length },
              { label: 'Products', value: products.length },
              { label: 'Hidden Products', value: products.filter((p) => p.hidden).length },
              { label: 'Clients', value: clients.length },
              { label: 'Blog Views (past year)', value: blogStats.totalViews.toLocaleString() },
              { label: 'Total Views', value: products.reduce((s, p) => s + p.viewCount, 0).toLocaleString() },
            ].map((k) => (
              <div key={k.label} className='bg-admin-surface border border-admin-border-subtle rounded-lg p-4'>
                <p className='text-xs text-admin-text-secondary uppercase tracking-wider mb-1'>{k.label}</p>
                <p className='text-xl font-semibold text-admin-text-primary'>{k.value}</p>
              </div>
            ))}
          </div>

          <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6'>
            <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>Top Blog Posts by Views</h3>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='border-b border-admin-border-subtle text-xs text-admin-text-secondary uppercase tracking-wider'>
                    <th className='text-left py-2'>#</th>
                    <th className='text-left py-2'>Post</th>
                    <th className='text-right py-2'>Views</th>
                  </tr>
                </thead>
                <tbody>
                  {blogStats.topPosts.map((post, index) => (
                    <tr key={`${post.title}-${index}`} className='border-b border-admin-border-subtle/50'>
                      <td className='py-2 text-admin-text-secondary'>{index + 1}</td>
                      <td className='py-2 text-admin-text-primary'>{post.title}</td>
                      <td className='py-2 text-right text-admin-text-primary'>{post.views.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6'>
            <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>Core Web Vitals (Last 7 Days)</h3>
            <p className='text-xs text-admin-text-secondary mb-4'>Total captured vitals events: {webVitals.totalEvents.toLocaleString()}</p>
            <div className='grid grid-cols-1 xl:grid-cols-2 gap-6'>
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='border-b border-admin-border-subtle text-xs text-admin-text-secondary uppercase tracking-wider'>
                      <th className='text-left py-2'>Metric</th>
                      <th className='text-right py-2'>Good</th>
                      <th className='text-right py-2'>Needs Work</th>
                      <th className='text-right py-2'>Poor</th>
                      <th className='text-right py-2'>Avg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metricRows.length > 0 ? (
                      metricRows.map(([metric, stats]) => (
                        <tr key={metric} className='border-b border-admin-border-subtle/50'>
                          <td className='py-2 text-admin-text-primary font-medium'>{metric}</td>
                          <td className='py-2 text-right text-emerald-600'>{stats.good}</td>
                          <td className='py-2 text-right text-amber-600'>{stats.needsImprovement}</td>
                          <td className='py-2 text-right text-rose-600'>{stats.poor}</td>
                          <td className='py-2 text-right text-admin-text-secondary'>{stats.avgValue}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className='py-3 text-admin-text-secondary'>
                          No web vitals data captured yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='border-b border-admin-border-subtle text-xs text-admin-text-secondary uppercase tracking-wider'>
                      <th className='text-left py-2'>Route</th>
                      <th className='text-right py-2'>Events</th>
                      <th className='text-right py-2'>Poor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length > 0 ? (
                      pageRows.map(([route, stats]) => (
                        <tr key={route} className='border-b border-admin-border-subtle/50'>
                          <td className='py-2 text-admin-text-primary font-medium'>{route}</td>
                          <td className='py-2 text-right text-admin-text-secondary'>{stats.total}</td>
                          <td className='py-2 text-right text-rose-600'>{stats.poor}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className='py-3 text-admin-text-secondary'>
                          No route vitals data captured yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Revenue chart */}
          <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6'>
            <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>Revenue — Last 6 Months (TTD)</h3>
            <ResponsiveContainer width='100%' height={220}>
              <LineChart data={revenueData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray='3 3' stroke='rgba(201,168,76,0.1)' />
                <XAxis dataKey='month' tick={{ fill: 'var(--admin-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--admin-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} width={60} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: 'var(--admin-surface)', border: '1px solid var(--admin-border-subtle)', color: 'var(--admin-text-primary)', fontSize: 12 }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any) => (v ? [`TTD ${v.toLocaleString('en-TT', { minimumFractionDigits: 2 })}`, 'Revenue'] : ['', 'Revenue'])}
                />
                <Line type='monotone' dataKey='revenueTTD' stroke='var(--admin-accent-primary)' strokeWidth={2} dot={{ fill: 'var(--admin-accent-primary)', r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Job pipeline */}
          <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6'>
            <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>Job Pipeline by Status</h3>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='border-b border-admin-border-subtle text-xs text-admin-text-secondary uppercase tracking-wider'>
                    <th className='text-left py-2'>Status</th>
                    <th className='text-right py-2'>Count</th>
                    <th className='text-right py-2'>Total Value (TTD)</th>
                    <th className='text-right py-2'>Total Value (USD)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(jobStats?.byStatus ?? {})
                    .sort(([, a], [, b]) => (b ?? 0) - (a ?? 0))
                    .map(([status, count]) => {
                      const statusJobs = jobs.filter((j) => j.status === status);
                      const total = statusJobs.reduce((s, j) => s + j.totalAmountTTD, 0);
                      return (
                        <tr key={status} className='border-b border-admin-border-subtle/50'>
                          <td className='py-2 text-admin-text-primary'>{STATUS_LABELS[status] ?? status}</td>
                          <td className='py-2 text-right text-admin-text-secondary'>{count}</td>
                          <td className='py-2 text-right text-admin-text-primary'>${total.toLocaleString('en-TT', { minimumFractionDigits: 2 })}</td>
                          <td className='py-2 text-right text-admin-text-secondary'>${(total / TTD_USD).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top products */}
          <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6'>
            <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>Top 10 Products by Views</h3>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='border-b border-admin-border-subtle text-xs text-admin-text-secondary uppercase tracking-wider'>
                    <th className='text-left py-2'>#</th>
                    <th className='text-left py-2'>Product</th>
                    <th className='text-left py-2'>Type</th>
                    <th className='text-right py-2'>Views</th>
                    <th className='text-right py-2'>Inquiries</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p, i) => (
                    <tr key={p.id} className='border-b border-admin-border-subtle/50'>
                      <td className='py-2 text-admin-text-secondary'>{i + 1}</td>
                      <td className='py-2 text-admin-text-primary font-medium'>{p.name}</td>
                      <td className='py-2 text-admin-text-secondary capitalize'>{p.materialType}</td>
                      <td className='py-2 text-right text-admin-text-primary'>{p.viewCount.toLocaleString()}</td>
                      <td className='py-2 text-right text-admin-text-secondary'>{p.inquiryCount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Export */}
          <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6'>
            <h3 className='text-sm font-semibold text-admin-text-primary mb-4'>Export Data</h3>
            <div className='flex flex-wrap gap-3'>
              <button
                onClick={() => exportJobsCSV(jobs)}
                className='flex items-center gap-2 px-4 py-2 border border-admin-border-subtle text-admin-text-secondary hover:border-admin-accent-primary hover:text-admin-accent-primary text-sm rounded transition-colors'
              >
                <HiDownload size={15} />
                Jobs CSV
              </button>
              <button
                onClick={() => exportProductsCSV(products)}
                className='flex items-center gap-2 px-4 py-2 border border-admin-border-subtle text-admin-text-secondary hover:border-admin-accent-primary hover:text-admin-accent-primary text-sm rounded transition-colors'
              >
                <HiDownload size={15} />
                Products CSV
              </button>
              <button
                onClick={() => exportClientsCSV(clients)}
                className='flex items-center gap-2 px-4 py-2 border border-admin-border-subtle text-admin-text-secondary hover:border-admin-accent-primary hover:text-admin-accent-primary text-sm rounded transition-colors'
              >
                <HiDownload size={15} />
                Clients CSV
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
