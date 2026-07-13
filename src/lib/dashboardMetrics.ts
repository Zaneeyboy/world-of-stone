/**
 * Admin Dashboard Metrics Utilities
 * Calculates KPIs and trends for the dashboard
 */

import { getProducts } from './firestore';
import { getLeads, getLeadConversionStats } from './firestore';
import { getInvoices, getInvoiceStats } from './firestore';
import type { Product, Lead, Invoice } from '@/types';

export interface DashboardMetrics {
  revenue: {
    total: number;
    trend: number;
    currencyTTD: number;
    currencyUSD: number;
  };
  leads: {
    total: number;
    newCount: number;
    conversionRate: number;
    trend: number;
  };
  invoices: {
    pendingCount: number;
    totalValue: number;
    overdueValue: number;
    trend: number;
  };
  products: {
    mostViewedName: string;
    mostViewedCount: number;
    highestInterestName: string;
    highestInterestCount: number;
  };
}

export interface ProductTrendData {
  date: string;
  views: number;
  inquiries: number;
}

export interface LeadFunnelData {
  name: string;
  value: number;
}

/**
 * Calculate revenue trend (compares revenue vs previous period)
 * For now, returns a static percentage. In production, track monthly data.
 */
function calculateRevenueTrend(): number {
  // TODO: Compare current month vs previous month
  return 12;
}

/**
 * Calculate lead trend
 */
function calculateLeadTrend(totalLeads: number): number {
  // TODO: Compare current week vs previous week
  return 5;
}

/**
 * Calculate invoice trend
 */
function calculateInvoiceTrend(): number {
  // TODO: Compare current month vs previous month
  return -3; // Fewer invoices (negative trend)
}

/**
 * Get main dashboard metrics
 */
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const [products, leads, invoices, leadsStats, invoicesStats] = await Promise.all([getProducts({}, 'newest', 100), getLeads(), getInvoices(), getLeadConversionStats(), getInvoiceStats()]);

  // Calculate product insights
  const sortedByViews = [...products].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0));
  const sortedByInquiries = [...products].sort((a, b) => (b.inquiryCount ?? 0) - (a.inquiryCount ?? 0));

  const mostViewed = sortedByViews[0];
  const highestInterest = sortedByInquiries[0];

  // Calculate revenue from paid invoices
  const totalRevenueTTD = invoicesStats?.totalPaid ?? 0;
  const exchangeRate = parseFloat(process.env.NEXT_PUBLIC_TTD_USD_RATE || '6.78');
  const totalRevenueUSD = totalRevenueTTD / exchangeRate;

  // Calculate pending invoices
  const pendingInvoices = invoices.filter((inv) => inv.status !== 'paid' && inv.status !== 'cancelled');
  const pendingValue = pendingInvoices.reduce((sum, inv) => sum + (inv.totalTTD || 0), 0);

  // Calculate overdue invoices
  const now = Date.now();
  const overdueInvoices = pendingInvoices.filter((inv) => {
    if (!inv.dueAt) return false;
    return inv.dueAt < now;
  });
  const overdueValue = overdueInvoices.reduce((sum, inv) => sum + (inv.totalTTD || 0), 0);

  // Calculate new leads (created in last 7 days)
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newLeads = leads.filter((l) => l.createdAt > sevenDaysAgo).length;

  return {
    revenue: {
      total: totalRevenueTTD,
      trend: calculateRevenueTrend(),
      currencyTTD: totalRevenueTTD,
      currencyUSD: totalRevenueUSD,
    },
    leads: {
      total: leads.length,
      newCount: newLeads,
      conversionRate: leadsStats?.conversionRate ?? 0,
      trend: calculateLeadTrend(leads.length),
    },
    invoices: {
      pendingCount: pendingInvoices.length,
      totalValue: pendingValue,
      overdueValue: overdueValue,
      trend: calculateInvoiceTrend(),
    },
    products: {
      mostViewedName: mostViewed?.name ?? 'N/A',
      mostViewedCount: mostViewed?.viewCount ?? 0,
      highestInterestName: highestInterest?.name ?? 'N/A',
      highestInterestCount: highestInterest?.inquiryCount ?? 0,
    },
  };
}

/**
 * Get product trend data for the last 30 days
 */
export async function getProductTrendData(limit = 5): Promise<ProductTrendData[]> {
  const products = await getProducts({}, 'most_viewed', limit);

  // TODO: Fetch daily analytics from analytics_events collection
  // For now, return mock data
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  });

  return dates.map((date, i) => ({
    date,
    views: Math.floor(Math.random() * 50) + 20,
    inquiries: Math.floor(Math.random() * 8) + 2,
  }));
}

/**
 * Get lead funnel data
 */
export async function getLeadFunnelData(): Promise<LeadFunnelData[]> {
  const leads = await getLeads();
  const stats = await getLeadConversionStats();

  const statusCounts = {
    new: leads.filter((l) => l.status === 'new').length,
    contacted: leads.filter((l) => l.status === 'contacted').length,
    quoted: leads.filter((l) => l.status === 'quoted').length,
    won: leads.filter((l) => l.status === 'won').length,
  };

  return [
    { name: 'All Leads', value: leads.length },
    { name: 'Contacted', value: statusCounts.contacted },
    { name: 'Quoted', value: statusCounts.quoted },
    { name: 'Won', value: statusCounts.won },
  ];
}

/**
 * Get recent activity for dashboard feed
 */
export async function getRecentActivity(limit = 10): Promise<Array<{ type: string; message: string; timestamp: number }>> {
  const [leads, invoices, products] = await Promise.all([getLeads(), getInvoices(), getProducts({}, 'newest', 10)]);

  const activities: Array<{ type: string; message: string; timestamp: number }> = [];

  // Add recent leads
  leads.slice(0, 3).forEach((lead) => {
    activities.push({
      type: 'lead',
      message: `New lead: ${lead.clientName || 'Unknown'}`,
      timestamp: lead.createdAt || 0,
    });
  });

  // Add recent invoices
  invoices.slice(0, 3).forEach((invoice) => {
    activities.push({
      type: 'invoice',
      message: `Invoice ${invoice.invoiceNumber} - ${invoice.status}`,
      timestamp: invoice.issuedAt || 0,
    });
  });

  // Add recent products
  products.slice(0, 2).forEach((product) => {
    activities.push({
      type: 'product',
      message: `Product updated: ${product.name}`,
      timestamp: product.updatedAt || 0,
    });
  });

  return activities.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
}

/**
 * Get revenue heatmap data (product × date)
 * For Advanced Analytics / Reports page
 */
export async function getRevenueHeatmapData(): Promise<Array<{ product: string; date: string; value: number; revenue: number }>> {
  const invoices = await getInvoices();
  const products = await getProducts({}, 'newest', 100);

  const heatmapData: Array<{ product: string; date: string; value: number; revenue: number }> = [];

  // Group by material name and date
  const materialMap = new Map<string, Map<string, { count: number; revenue: number }>>();

  // Initialize materials from products
  products.forEach((product) => {
    materialMap.set(product.name, new Map());
  });

  // Group invoices by material name and date
  invoices
    .filter((inv) => inv.status === 'paid')
    .forEach((invoice) => {
      invoice.lineItems?.forEach((item) => {
        const materialName = item.materialName || item.description;
        if (materialMap.has(materialName)) {
          const dateStr = new Date(invoice.paidAt || invoice.issuedAt).toISOString().split('T')[0];
          const dateMap = materialMap.get(materialName)!;
          if (!dateMap.has(dateStr)) {
            dateMap.set(dateStr, { count: 0, revenue: 0 });
          }
          const entry = dateMap.get(dateStr)!;
          entry.count += 1;
          entry.revenue += item.unitPrice * item.quantity;
        }
      });
    });

  // Convert to heatmap format
  materialMap.forEach((dateMap, materialName) => {
    dateMap.forEach((data, date) => {
      heatmapData.push({
        product: materialName,
        date,
        value: data.count,
        revenue: data.revenue,
      });
    });
  });

  return heatmapData;
}

/**
 * Get source attribution data
 * Shows lead source performance and revenue
 */
export async function getSourceAttributionData(): Promise<Array<{ source: string; totalLeads: number; converted: number; revenue: number }>> {
  const leads = await getLeads();
  const invoices = await getInvoices().then((invs) => invs.filter((inv) => inv.status === 'paid'));

  const sourceMap = new Map<string, { totalLeads: number; converted: number; revenue: number }>();

  // Initialize sources
  const sources = ['product-page', 'quote-form', 'contact-form', 'whatsapp', 'website-interaction'];
  sources.forEach((source) => {
    sourceMap.set(source, { totalLeads: 0, converted: 0, revenue: 0 });
  });

  // Count leads by source
  leads.forEach((lead) => {
    const sourceData = sourceMap.get(lead.source) || { totalLeads: 0, converted: 0, revenue: 0 };
    sourceData.totalLeads += 1;

    if (['quoted', 'won'].includes(lead.status)) {
      sourceData.converted += 1;
    }

    sourceMap.set(lead.source, sourceData);
  });

  // Attribute revenue to sources based on leads
  invoices.forEach((invoice) => {
    // Find the lead that generated this invoice
    const leadId = leads.find((l) => l.id === invoice.linkedJobId || l.clientEmail === invoice.clientEmail)?.id;
    if (leadId) {
      const lead = leads.find((l) => l.id === leadId);
      if (lead) {
        const sourceData = sourceMap.get(lead.source);
        if (sourceData) {
          sourceData.revenue += invoice.totalTTD || 0;
        }
      }
    }
  });

  // Convert to array and sort by revenue
  return Array.from(sourceMap.entries())
    .map(([source, data]) => ({ source, ...data }))
    .sort((a, b) => b.revenue - a.revenue);
}

/**
 * Get detailed funnel data with conversion metrics
 */
export async function getDetailedFunnelData(): Promise<Array<{ stage: string; count: number; conversionRate: number; avgLifetime: number }>> {
  const leads = await getLeads();

  const stages = [
    { stage: 'All Leads', status: ['new', 'contacted', 'quoted', 'won', 'lost'] },
    { stage: 'Contacted', status: ['contacted', 'quoted', 'won', 'lost'] },
    { stage: 'Quoted', status: ['quoted', 'won', 'lost'] },
    { stage: 'Won', status: ['won'] },
  ];

  const previousCounts = [leads.length];
  const funnelData = [];

  for (let i = 0; i < stages.length; i++) {
    const stageData = stages[i];
    const stageLeads = leads.filter((l) => stageData.status.includes(l.status));
    const count = stageLeads.length;
    const conversionRate = previousCounts[i] > 0 ? ((count / previousCounts[i]) * 100).toFixed(1) : '100';

    // Calculate average days in stage
    const avgLifetime =
      stageLeads.length > 0 ? Math.round(stageLeads.reduce((sum, l) => sum + (l.lastContactedAt ? (l.lastContactedAt - l.createdAt) / (1000 * 60 * 60 * 24) : 0), 0) / stageLeads.length) : 0;

    funnelData.push({
      stage: stageData.stage,
      count,
      conversionRate: parseFloat(conversionRate as string),
      avgLifetime,
    });

    if (i < stages.length - 1) {
      previousCounts.push(count);
    }
  }

  return funnelData;
}
