'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { applyLineItemPromotions, createClient, createJob, deleteJob, getActivePromotions, getAllProductsAdmin, getClients, getInvoices, getJobs, getLeads, getNextJobNumber, updateJob, updateLead } from '@/lib/firestore';
import { leadAfterQuote, leadToQuoteDraft } from '@/lib/leadToQuote';
import { calculateJobTotals, calculateTotalsFromParts, roundCents } from '@/lib/money';
import { discountForJobSave, jobCanBeMarkedPaid, jobIsAcceptedOrLater, jobLineItemsChanged, jobUsesManualTotal, manualTotalForJobEdit } from '@/lib/jobBilling';
import { invoicedUnpaidTTD, sumReceivedRevenue } from '@/lib/revenue';
import { DEFAULT_QUOTE_PAYMENT_TERM } from '@/lib/quoteTerms';
import type { Job, JobStatus, JobLineItem, ServiceType, Client, Lead, Product, Invoice, Promotion } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiDownload, HiChevronDown, HiSearch, HiChevronUp, HiLink, HiMail, HiDotsVertical } from 'react-icons/hi';
import { FaWhatsapp } from 'react-icons/fa';
import { quoteShareMessage, sharePdf } from '@/lib/sharePdf';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, CACHE_KEYS } from '@/lib/adminCache';

// ─── Constants ────────────────────────────────────────────────────────────────

const JOB_STATUSES: Array<{ value: JobStatus; label: string }> = [
  { value: 'quote', label: 'Quote' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'invoiced', label: 'Invoiced' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SERVICE_TYPES: Array<{ value: ServiceType; label: string }> = [
  { value: 'kitchen_top', label: 'Kitchen Top' },
  { value: 'backsplash', label: 'Backsplash' },
  { value: 'waterfall_edge', label: 'Waterfall Edge' },
  { value: 'vanity', label: 'Vanity' },
  { value: 'staircase', label: 'Staircase' },
  { value: 'wall_cladding', label: 'Wall Cladding' },
  { value: 'pool_edge', label: 'Pool Edge' },
  { value: 'fountain', label: 'Fountain' },
  { value: 'flooring', label: 'Flooring' },
  { value: 'other', label: 'Other' },
];

type PricingMode = 'sqft' | 'sheet' | 'unit' | 'none';

interface LineItemForm {
  _key: string;
  materialId: string;
  description: string;
  serviceType: ServiceType;
  materialName: string;
  pricingMode: PricingMode;
  sqft: string;
  pricePerSqFt: string;
  sheets: string;
  pricePerSheet: string;
  quantity: string;
  unitPrice: string;
  notes: string;
}

interface JobForm {
  clientSearchQuery: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  saveAsClient: boolean;
  title: string;
  status: JobStatus;
  notes: string;
  vatPercent: string;
  paymentTerms: 'fifty_down_completion' | 'on_completion';
  manualTotal: string;
  useManualTotal: boolean;
  lineItems: LineItemForm[];
}

function newLineItem(): LineItemForm {
  return {
    _key: `${Date.now()}-${Math.random()}`,
    materialId: '',
    description: '',
    serviceType: 'other',
    materialName: '',
    pricingMode: 'sqft',
    sqft: '',
    pricePerSqFt: '',
    sheets: '',
    pricePerSheet: '',
    quantity: '1',
    unitPrice: '',
    notes: '',
  };
}

function calcLineTotal(item: LineItemForm): number {
  if (item.pricingMode === 'sqft') {
    return (parseFloat(item.sqft) || 0) * (parseFloat(item.pricePerSqFt) || 0);
  }
  if (item.pricingMode === 'sheet') {
    return (parseFloat(item.sheets) || 0) * (parseFloat(item.pricePerSheet) || 0);
  }
  if (item.pricingMode === 'unit') {
    return (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0);
  }
  return 0;
}

function fmtTTD(n: number) {
  return 'TTD ' + n.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function sanitizeFilenamePart(value: string) {
  return value
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildQuotePdfFilename(job: Job) {
  const client = sanitizeFilenamePart(job.clientName || 'Client');
  const number = sanitizeFilenamePart(job.jobNumber || 'Quote');
  const created = new Date(job.createdAt || Date.now()).toISOString().slice(0, 10);
  return `${client} - ${number} - ${created}.pdf`;
}

const EMPTY_FORM: JobForm = {
  clientSearchQuery: '',
  clientId: '',
  clientName: '',
  clientPhone: '',
  clientEmail: '',
  clientAddress: '',
  saveAsClient: false,
  title: '',
  status: 'quote',
  notes: '',
  vatPercent: '0',
  paymentTerms: DEFAULT_QUOTE_PAYMENT_TERM,
  manualTotal: '',
  useManualTotal: false,
  lineItems: [],
};

// ─── Page shell ──────────────────────────────────────────────────────────────

export default function AdminJobsPage() {
  return (
    <AdminShell title='Jobs & Quotes'>
      <JobsContent />
    </AdminShell>
  );
}

// ─── Main content ─────────────────────────────────────────────────────────────

function JobsContent() {
  const [jobs, setJobs] = useState<Job[]>(() => getCache<Job[]>(CACHE_KEYS.JOBS) ?? []);
  const [clients, setClients] = useState<Client[]>(() => getCache<Client[]>(CACHE_KEYS.CLIENTS) ?? []);
  const [leads, setLeads] = useState<Lead[]>(() => getCache<Lead[]>(CACHE_KEYS.LEADS) ?? []);
  const [products, setProducts] = useState<Product[]>(() => getCache<Product[]>(CACHE_KEYS.PRODUCTS) ?? []);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.JOBS));
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [filterStatus, setFilterStatus] = useState<JobStatus | ''>('');
  const [form, setForm] = useState<JobForm>({ ...EMPTY_FORM, lineItems: [newLineItem()] });
  const [activeActionsMenuId, setActiveActionsMenuId] = useState<string | null>(null);
  const [activeActionsMenuPos, setActiveActionsMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [downloadingJobId, setDownloadingJobId] = useState<string | null>(null);
  // The lead this new quote was started from, if any (Leads → "Make quote").
  const [fromLead, setFromLead] = useState<Lead | null>(null);
  const leadDraftOpenedRef = useRef(false);
  const [dataReady, setDataReady] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  const tableAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setActiveActionsMenuId(null);
        setActiveActionsMenuPos(null);
      }
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const loadData = async (force = false) => {
    let usedCache = false;
    if (!force) {
      const cachedJobs = getCache<Job[]>(CACHE_KEYS.JOBS);
      const cachedClients = getCache<Client[]>(CACHE_KEYS.CLIENTS);
      const cachedLeads = getCache<Lead[]>(CACHE_KEYS.LEADS);
      const cachedProducts = getCache<Product[]>(CACHE_KEYS.PRODUCTS);
      if (cachedJobs && cachedClients) {
        setJobs(cachedJobs);
        setClients(cachedClients);
        if (cachedLeads) setLeads(cachedLeads);
        if (cachedProducts) setProducts(cachedProducts);
        usedCache = true;
        setLoading(false);
      }
    }

    if (!usedCache || force) {
      setLoading(true);
    }

    try {
      const [jobsData, clientsData, leadsData, productsData, invoicesData, promotionsData] = await Promise.all([getJobs(), getClients(), getLeads(), getAllProductsAdmin(), getInvoices(), getActivePromotions()]);
      const sorted = jobsData.sort((a, b) => b.createdAt - a.createdAt);
      setJobs(sorted);
      setClients(clientsData);
      setLeads(leadsData);
      setProducts(productsData);
      setInvoices(invoicesData);
      setPromotions(promotionsData);
      setCache(CACHE_KEYS.JOBS, sorted);
      setCache(CACHE_KEYS.CLIENTS, clientsData);
      setCache(CACHE_KEYS.LEADS, leadsData);
      setCache(CACHE_KEYS.PRODUCTS, productsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setDataReady(true);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredJobs = useMemo(() => {
    if (!filterStatus) return jobs;
    return jobs.filter((j) => j.status === filterStatus);
  }, [jobs, filterStatus]);

  const stats = useMemo(
    () => ({
      total: jobs.filter((j) => ['accepted', 'in_progress', 'completed', 'invoiced', 'paid'].includes(j.status)).length,
      quotes: jobs.filter((j) => j.status === 'quote').length,
      pipelineTTD: jobs.filter((j) => ['accepted', 'in_progress', 'completed', 'invoiced'].includes(j.status)).reduce((s, j) => s + j.totalAmountTTD, 0),
      revenueTTD: sumReceivedRevenue(invoices),
      invoicedUnpaidTTD: invoicedUnpaidTTD(invoices),
    }),
    [jobs, invoices],
  );

  const columns = useMemo<ColumnDef<Job>[]>(
    () => [
      {
        id: 'jobNumber',
        accessorKey: 'jobNumber',
        header: 'Job #',
        cell: ({ row }) => <span className='font-mono font-semibold text-admin-text-primary'>{row.original.jobNumber}</span>,
      },
      {
        id: 'clientName',
        accessorKey: 'clientName',
        header: 'Client',
        cell: ({ row }) => (
          <div>
            <p className='font-semibold text-admin-text-primary'>{row.original.clientName}</p>
            {row.original.clientPhone && <p className='text-xs text-admin-text-muted'>{row.original.clientPhone}</p>}
            {row.original.clientEmail && <p className='text-xs text-admin-text-muted'>{row.original.clientEmail}</p>}
          </div>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className='relative w-max'>
            <select
              className='admin-input text-xs appearance-none pr-7 cursor-pointer'
              value={row.original.status}
              onChange={(e) => handleStatusChange(row.original, e.target.value as JobStatus)}
              onClick={(e) => e.stopPropagation()}
            >
              {JOB_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className='pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-admin-text-secondary'>
              <HiChevronDown size={11} />
            </div>
          </div>
        ),
      },
      {
        id: 'totalAmountTTD',
        accessorKey: 'totalAmountTTD',
        header: 'Total',
        cell: ({ row }) => <span className='font-medium text-admin-text-primary'>{fmtTTD(row.original.totalAmountTTD)}</span>,
      },
      {
        id: 'lineItemCount',
        header: 'Items',
        cell: ({ row }) => (
          <span className='text-xs text-admin-text-muted bg-admin-surface-2 px-2 py-1 rounded-full'>
            {row.original.lineItems.length} {row.original.lineItems.length === 1 ? 'item' : 'items'}
          </span>
        ),
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => <span className='text-xs text-admin-text-muted'>{new Date(row.original.createdAt).toLocaleDateString()}</span>,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='relative flex justify-end'>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (activeActionsMenuId === row.original.id) {
                  setActiveActionsMenuId(null);
                  setActiveActionsMenuPos(null);
                  return;
                }

                const buttonRect = e.currentTarget.getBoundingClientRect();
                const tableRect = tableAreaRef.current?.getBoundingClientRect();
                if (tableRect) {
                  const width = 192;
                  const left = Math.min(Math.max(8, buttonRect.right - tableRect.left - width), Math.max(8, tableRect.width - width - 8));
                  setActiveActionsMenuPos({
                    top: buttonRect.bottom - tableRect.top + 8,
                    left,
                  });
                }
                setActiveActionsMenuId(row.original.id);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Open actions menu'
            >
              <HiDotsVertical size={16} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
          </div>
        ),
      },
    ],
    [activeActionsMenuId],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  const openNew = () => {
    setForm({ ...EMPTY_FORM, lineItems: [newLineItem()] });
    setEditingId(null);
    setEditingJob(null);
    setFromLead(null);
    setFormOpen(true);
  };

  // Leads page links here with ?fromLead=<id>. Once the lead and products have loaded,
  // open a new quote filled in from that lead. Prices come only from each product's own rate.
  useEffect(() => {
    if (leadDraftOpenedRef.current || loading || !dataReady) return;
    const leadId = new URLSearchParams(window.location.search).get('fromLead');
    if (!leadId) return;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    if ((lead.productIds?.length ?? 0) > 0 && products.length === 0) return;
    leadDraftOpenedRef.current = true;
    const draft = leadToQuoteDraft(lead, products);
    const lines: LineItemForm[] = draft.lines.map((line) => ({
      ...newLineItem(),
      materialId: line.materialId,
      materialName: line.materialName,
      description: line.materialName,
      serviceType: lead.categories?.includes('kitchen-tops') ? 'kitchen_top' : 'other',
      sqft: line.sqft ? String(line.sqft) : '',
      pricePerSqFt: line.pricePerSqFt ? String(line.pricePerSqFt) : '',
    }));
    const matchingClient = clients.find((c) => c.phone && c.phone.replace(/\D/g, '') === draft.clientPhone.replace(/\D/g, ''));
    setForm({
      ...EMPTY_FORM,
      clientSearchQuery: draft.clientName,
      clientId: matchingClient?.id ?? '',
      clientName: draft.clientName,
      clientPhone: draft.clientPhone,
      clientEmail: draft.clientEmail,
      clientAddress: draft.clientAddress,
      saveAsClient: !matchingClient,
      title: draft.title,
      notes: draft.notes,
      lineItems: lines.length > 0 ? lines : [newLineItem()],
    });
    setEditingId(null);
    setEditingJob(null);
    setFromLead(lead);
    setFormOpen(true);
    window.history.replaceState(null, '', window.location.pathname);
  }, [loading, dataReady, leads, products, clients]); // eslint-disable-line react-hooks/exhaustive-deps

  const openEdit = (job: Job) => {
    const lineItemForms: LineItemForm[] = job.lineItems.map((li) => {
      let pricingMode: PricingMode = 'none';
      if (li.sqft !== undefined) pricingMode = 'sqft';
      else if (li.sheets !== undefined) pricingMode = 'sheet';
      else if (li.quantity !== undefined) pricingMode = 'unit';
      return {
        _key: li.id,
        materialId: li.materialId || '',
        description: li.description,
        serviceType: li.serviceType,
        materialName: li.materialName || '',
        pricingMode,
        sqft: li.sqft?.toString() || '',
        pricePerSqFt: li.pricePerSqFt?.toString() || '',
        sheets: li.sheets?.toString() || '',
        pricePerSheet: li.pricePerSheet?.toString() || '',
        quantity: li.quantity?.toString() || '1',
        unitPrice: li.unitPrice?.toString() || '',
        notes: li.notes || '',
      };
    });

    setForm({
      clientSearchQuery: job.clientName,
      clientId: job.clientId || '',
      clientName: job.clientName,
      clientPhone: job.clientPhone,
      clientEmail: job.clientEmail || '',
      clientAddress: job.clientAddress || '',
      saveAsClient: false,
      title: job.title,
      status: job.status,
      notes: job.notes || '',
      vatPercent: job.vatPercent?.toString() || '0',
      paymentTerms: (job.paymentTerms as 'fifty_down_completion' | 'on_completion') || 'fifty_down_completion',
      manualTotal: manualTotalForJobEdit(job).toString(),
      useManualTotal: jobUsesManualTotal(job),
      lineItems: lineItemForms.length > 0 ? lineItemForms : [newLineItem()],
    });
    setEditingId(job.id);
    setEditingJob(job);
    setFormOpen(true);
  };

  const handleStatusChange = async (job: Job, status: JobStatus) => {
    if (status === 'paid' && !jobCanBeMarkedPaid(job)) {
      toast.error('This job still has money owed. Record the remaining payment on the invoice first.');
      return;
    }
    try {
      await updateJob(job.id, { status });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status } : j)));
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteJob = async (id: string) => {
    if (!confirm('Delete this job? This cannot be undone.')) return;
    try {
      await deleteJob(id);
      toast.success('Job deleted');
      await loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete job');
    }
  };

  const handleDownloadPDF = async (job: Job) => {
    if (downloadingJobId === job.id) return;

    setDownloadingJobId(job.id);
    try {
      const url = `/api/quote/${job.id}/pdf?token=${encodeURIComponent(job.accessToken)}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = buildQuotePdfFilename(job);
      a.click();
      toast.success('Quote PDF downloaded');
    } catch (err) {
      console.error(err);
      toast.error('Failed to download PDF');
    } finally {
      setDownloadingJobId(null);
    }
  };

  /** Sends the quote PDF from the phone: share sheet with the file, or WhatsApp with a link. */
  const handleSendQuote = async (job: Job) => {
    if (downloadingJobId === job.id) return;
    setDownloadingJobId(job.id);
    try {
      const path = `/quote/${job.id}?token=${encodeURIComponent(job.accessToken)}`;
      const res = await fetch(`/api/quote/${job.id}/pdf?token=${encodeURIComponent(job.accessToken)}`);
      if (!res.ok) throw new Error(`Quote PDF failed (${res.status})`);
      const outcome = await sharePdf(await res.blob(), buildQuotePdfFilename(job), {
        phone: job.clientPhone || '',
        message: quoteShareMessage(job.clientName, job.jobNumber || '', `${window.location.origin}${path}`),
        title: `Quote ${job.jobNumber || ''}`.trim(),
      });
      if (outcome === 'whatsapp') toast.success('PDF downloaded. Attach it in the WhatsApp chat that opened.');
    } catch (err) {
      console.error(err);
      toast.error('Could not prepare the quote PDF');
    } finally {
      setDownloadingJobId(null);
    }
  };

  const handleCopyInvoiceLink = async (job: Job) => {
    const linked = invoices.some((invoice) => invoice.linkedJobId === job.id && invoice.status !== 'cancelled' && invoice.status !== 'draft');
    const hasRecords = invoices.some((invoice) => invoice.linkedJobId === job.id);
    // Older jobs carry the invoice number themselves, with no invoice record.
    if (!linked && (hasRecords || !job.invoiceNumber)) {
      toast.error(hasRecords ? 'This invoice is still a draft or was cancelled, so the customer can’t open it. Set it to issued first.' : 'No invoice has been generated for this job yet.');
      return;
    }

    const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const link = `${base}/invoice/${job.id}?token=${encodeURIComponent(job.accessToken)}`;

    try {
      await navigator.clipboard.writeText(link);
      toast.success('Invoice link copied.');
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  const handleCopyTestimonialLink = async (job: Job) => {
    const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const params = new URLSearchParams({
      jobId: job.id,
      projectTitle: job.title,
      token: job.accessToken,
    });
    const link = `${base}/testimonials?${params.toString()}`;

    try {
      await navigator.clipboard.writeText(link);
      toast.success('Testimonial request link copied.');
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  const buildFollowUpMessage = (job: Job) => {
    const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const googleReviewUrl = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL || '';
    const params = new URLSearchParams({
      jobId: job.id,
      projectTitle: job.title,
      token: job.accessToken,
    });
    const testimonialUrl = `${base}/testimonials?${params.toString()}`;

    const lines = [
      `Hi ${job.clientName},`,
      '',
      `Thank you for trusting World of Stone for "${job.title}" (Job #${job.jobNumber}).`,
      'We would appreciate your feedback:',
      '',
      googleReviewUrl ? `Google Review: ${googleReviewUrl}` : null,
      `Project Feedback + Photos: ${testimonialUrl}`,
      '',
      'Thank you again for your support.',
      'World of Stone',
    ].filter(Boolean);

    return lines.join('\n');
  };

  const normalizePhoneForWhatsapp = (phone: string) => phone.replace(/[^\d]/g, '');

  const handleOpenWhatsappFollowUp = (job: Job) => {
    const phone = normalizePhoneForWhatsapp(job.clientPhone || '');
    if (!phone) {
      toast.error('Client phone number is missing.');
      return;
    }

    const message = buildFollowUpMessage(job);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleOpenEmailFollowUp = (job: Job) => {
    if (!job.clientEmail) {
      toast.error('Client email is missing.');
      return;
    }

    const subject = `World of Stone follow-up for Job #${job.jobNumber}`;
    const body = buildFollowUpMessage(job);
    const mailto = `mailto:${encodeURIComponent(job.clientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
  };

  const handleSave = async (jobForm: JobForm) => {
    // Build typed line items
    const lineItems: JobLineItem[] = jobForm.lineItems.map((li, i) => {
      const lineTotal = calcLineTotal(li);
      const item: JobLineItem = {
        id: li._key || `item-${i}`,
        description: li.description,
        serviceType: li.serviceType,
        lineTotal,
      };
      if (li.materialId) item.materialId = li.materialId;
      if (li.materialName) item.materialName = li.materialName;
      if (li.notes) item.notes = li.notes;
      if (li.pricingMode === 'sqft') {
        item.sqft = parseFloat(li.sqft) || 0;
        item.pricePerSqFt = parseFloat(li.pricePerSqFt) || 0;
      } else if (li.pricingMode === 'sheet') {
        item.sheets = parseFloat(li.sheets) || 0;
        item.pricePerSheet = parseFloat(li.pricePerSheet) || 0;
      } else if (li.pricingMode === 'unit') {
        item.quantity = parseFloat(li.quantity) || 1;
        item.unitPrice = parseFloat(li.unitPrice) || 0;
      }
      return item;
    });

    const existingJob = editingId ? editingJob ?? jobs.find((job) => job.id === editingId) ?? null : null;
    const comparableExistingLines = (existingJob?.lineItems ?? []).map((item) => ({
      ...item,
      lineTotal: item.originalLineTotalTTD ?? item.lineTotal,
    }));
    const lineItemsChanged = existingJob ? jobLineItemsChanged(comparableExistingLines, lineItems) : true;
    const keepAcceptedPrice = Boolean(existingJob && jobIsAcceptedOrLater(existingJob.status) && !lineItemsChanged && !jobForm.useManualTotal);

    const subtotal = jobForm.useManualTotal ? parseFloat(jobForm.manualTotal) || 0 : lineItems.reduce((s, li) => s + li.lineTotal, 0);
    const vat = parseFloat(jobForm.vatPercent) || 0;
    const activePromotions = keepAcceptedPrice ? [] : await getActivePromotions();
    const promotionResult = applyLineItemPromotions(lineItems, activePromotions);
    const savedTotals = existingJob ? calculateJobTotals(existingJob) : null;
    const discountChoice = discountForJobSave({
      status: existingJob?.status ?? jobForm.status,
      lineItemsChanged: jobForm.useManualTotal ? true : lineItemsChanged,
      savedDiscountAmountTTD: savedTotals?.discountAmountTTD ?? 0,
      savedSubtotalBeforeDiscountTTD: savedTotals?.subtotalBeforeDiscountTTD ?? subtotal,
      liveDiscountAmountTTD: jobForm.useManualTotal ? 0 : promotionResult.discountAmountTTD,
      liveSubtotalBeforeDiscountTTD: jobForm.useManualTotal ? subtotal : promotionResult.subtotalBeforeDiscountTTD,
    });

    if (existingJob && discountChoice.priceWouldChange && !confirm('Changing the line items will update the agreed price. Continue?')) {
      return;
    }

    const totals = calculateTotalsFromParts({
      subtotalBeforeDiscountTTD: keepAcceptedPrice ? discountChoice.subtotalBeforeDiscountTTD : jobForm.useManualTotal ? subtotal : discountChoice.subtotalBeforeDiscountTTD,
      discountAmountTTD: keepAcceptedPrice ? discountChoice.discountAmountTTD : jobForm.useManualTotal ? 0 : discountChoice.discountAmountTTD,
      vatPercent: vat,
    });

    const finalizedLineItems = keepAcceptedPrice && existingJob ? existingJob.lineItems : jobForm.useManualTotal ? lineItems : promotionResult.adjustedLineItems;

    if (jobForm.status === 'paid' && (!existingJob || !jobCanBeMarkedPaid({ ...existingJob, totalAmountTTD: totals.totalTTD }))) {
      toast.error('This job still has money owed. Record the remaining payment on the invoice first.');
      return;
    }

    const jobData: Record<string, unknown> = {
      clientName: jobForm.clientName,
      clientPhone: jobForm.clientPhone,
      title: jobForm.title,
      status: jobForm.status,
      lineItems: finalizedLineItems,
      totalAmountTTD: totals.totalTTD,
      vatPercent: vat,
      paymentTerms: jobForm.paymentTerms,
      subtotalBeforeDiscountTTD: totals.subtotalBeforeDiscountTTD,
      discountAmountTTD: totals.discountAmountTTD,
      usesManualTotal: jobForm.useManualTotal,
      appliedPromotionIds: keepAcceptedPrice && existingJob ? existingJob.appliedPromotionIds ?? [] : jobForm.useManualTotal ? [] : promotionResult.appliedPromotionIds,
      appliedPromotionSummary: keepAcceptedPrice && existingJob ? existingJob.appliedPromotionSummary ?? [] : jobForm.useManualTotal ? [] : promotionResult.appliedPromotionSummary,
    };
    if (jobForm.clientEmail) jobData.clientEmail = jobForm.clientEmail;
    if (jobForm.clientAddress) jobData.clientAddress = jobForm.clientAddress;
    if (jobForm.clientId) jobData.clientId = jobForm.clientId;
    if (jobForm.notes) jobData.notes = jobForm.notes;
    if (editingId) {
      // Emptying a box has to clear what was saved, and a new price changes what is still owed.
      Object.assign(jobData, { clientEmail: jobForm.clientEmail, clientAddress: jobForm.clientAddress, notes: jobForm.notes });
      if (typeof existingJob?.amountPaidTTD === 'number') jobData.balanceRemainingTTD = Math.max(0, roundCents(totals.totalTTD - existingJob.amountPaidTTD));
    }

    if (!editingId) {
      jobData.jobNumber = await getNextJobNumber();
      jobData.accessToken = crypto.randomUUID();
    }

    // "Save as new client record" was shown on the form but never saved anything.
    if (!editingId && !jobForm.clientId && jobForm.saveAsClient && jobForm.clientName.trim() && jobForm.clientPhone.trim()) {
      try {
        const clientId = await createClient({
          name: jobForm.clientName.trim(),
          phone: jobForm.clientPhone.trim(),
          ...(jobForm.clientEmail.trim() ? { email: jobForm.clientEmail.trim() } : {}),
          ...(jobForm.clientAddress.trim() ? { address: jobForm.clientAddress.trim() } : {}),
        });
        jobData.clientId = clientId;
      } catch (clientErr) {
        console.error(clientErr);
        toast.error('Could not save the client record. The quote will still be saved.');
      }
    }

    try {
      if (editingId) {
        await updateJob(editingId, jobData);
        toast.success('Job updated successfully');
      } else {
        const newJobId = await createJob(jobData as Parameters<typeof createJob>[0]);
        toast.success('Job created successfully');
        if (fromLead) {
          try {
            await updateLead(fromLead.id, leadAfterQuote(fromLead, newJobId));
          } catch (leadErr) {
            console.error(leadErr);
            toast.error('Quote saved, but the lead could not be marked as quoted.');
          }
          setFromLead(null);
        }
      }
      setFormOpen(false);
      await loadData(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save job');
    }
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Jobs & Quotes</h1>
          <p className='text-admin-text-secondary text-sm'>Create, manage and track all customer quotes and jobs.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Job / Quote
        </button>
      </div>

      {/* KPI stats */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
        {[
          { label: 'Total Jobs', value: stats.total },
          { label: 'Open Quotes', value: stats.quotes },
          { label: 'Pipeline', value: fmtTTD(stats.pipelineTTD) },
          { label: 'Revenue', value: fmtTTD(stats.revenueTTD) },
          { label: 'Invoiced, not yet paid', value: fmtTTD(stats.invoicedUnpaidTTD) },
        ].map((s) => (
          <div key={s.label} className='bg-admin-surface border border-admin-border-subtle rounded-xl p-4'>
            <p className='text-xs text-admin-text-tertiary uppercase tracking-wider'>{s.label}</p>
            <p className='text-xl font-bold text-admin-text-primary mt-1'>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Status filter pills */}
      <div className='flex items-center gap-2 flex-wrap'>
        <button
          onClick={() => setFilterStatus('')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === '' ? 'bg-admin-accent-primary text-white' : 'bg-admin-surface border border-admin-border-subtle text-admin-text-secondary hover:text-admin-text-primary'}`}
        >
          All
        </button>
        {JOB_STATUSES.map((s) => (
          <button
            key={s.value}
            onClick={() => setFilterStatus(s.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === s.value ? 'bg-admin-accent-primary text-white' : 'bg-admin-surface border border-admin-border-subtle text-admin-text-secondary hover:text-admin-text-primary'}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <AdminTableSkeleton columns={8} />
      ) : (
        <div ref={tableAreaRef} className='relative'>
          <AdminDataTable
            columns={columns}
            data={filteredJobs}
            searchColumn='clientName'
            searchPlaceholder='Search by client name, phone, job # or title…'
            pageSize={15}
            emptyState={
              <div className='flex flex-col items-center gap-3'>
                <p className='text-admin-text-muted text-sm'>No jobs found{filterStatus ? ` with status "${filterStatus}"` : ''}.</p>
                <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                  Create your first job / quote →
                </button>
              </div>
            }
          />

          {activeActionsMenuId &&
            activeActionsMenuPos &&
            (() => {
              const activeJob = jobs.find((job) => job.id === activeActionsMenuId);
              if (!activeJob) return null;

              return (
                <div
                  ref={actionsMenuRef}
                  style={{ top: activeActionsMenuPos.top, left: activeActionsMenuPos.left }}
                  className='absolute w-48 origin-top-right rounded-xl border border-admin-border-subtle bg-admin-surface shadow-xl z-[120] transition-all duration-180 opacity-100 translate-y-0 scale-100'
                >
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      openEdit(activeJob);
                    }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2 transition-colors text-left rounded-t-xl'
                  >
                    <HiPencil size={15} />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      handleDownloadPDF(activeJob);
                    }}
                    disabled={downloadingJobId === activeJob.id}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm transition-colors text-left ${
                      downloadingJobId === activeJob.id
                        ? 'text-admin-text-muted cursor-not-allowed bg-admin-surface-2'
                        : 'text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2'
                    }`}
                  >
                    <HiDownload size={15} />
                    {downloadingJobId === activeJob.id ? 'Generating PDF...' : 'Download PDF'}
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      void handleSendQuote(activeJob);
                    }}
                    disabled={downloadingJobId === activeJob.id}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2 transition-colors text-left disabled:cursor-not-allowed disabled:text-admin-text-muted'
                  >
                    <FaWhatsapp size={14} />
                    Send quote PDF
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      void handleCopyTestimonialLink(activeJob);
                    }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2 transition-colors text-left'
                  >
                    <HiLink size={15} />
                    Copy Testimonial Link
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      void handleCopyInvoiceLink(activeJob);
                    }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2 transition-colors text-left'
                  >
                    <HiLink size={15} />
                    Copy Invoice Link
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      handleOpenWhatsappFollowUp(activeJob);
                    }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2 transition-colors text-left'
                  >
                    <FaWhatsapp size={14} />
                    WhatsApp Follow-up
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      handleOpenEmailFollowUp(activeJob);
                    }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface-2 transition-colors text-left'
                  >
                    <HiMail size={15} />
                    Email Follow-up
                  </button>
                  <button
                    onClick={() => {
                      setActiveActionsMenuId(null);
                      setActiveActionsMenuPos(null);
                      handleDeleteJob(activeJob.id);
                    }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-admin-accent-danger hover:bg-admin-accent-danger-light transition-colors text-left rounded-b-xl'
                  >
                    <HiTrash size={15} />
                    Delete
                  </button>
                </div>
              );
            })()}
        </div>
      )}

      {formOpen && <JobFormModal form={form} setForm={setForm} clients={clients} leads={leads} products={products} promotions={promotions} editingId={editingId} editingJob={editingJob} onSave={handleSave} onClose={() => { setFormOpen(false); setFromLead(null); }} />}
    </div>
  );
}

// ─── Job Form Modal (slide-in panel) ─────────────────────────────────────────

interface JobFormModalProps {
  form: JobForm;
  setForm: React.Dispatch<React.SetStateAction<JobForm>>;
  clients: Client[];
  leads: Lead[];
  products: Product[];
  promotions: Promotion[];
  editingId: string | null;
  editingJob: Job | null;
  onSave: (form: JobForm) => Promise<void>;
  onClose: () => void;
}

type ExistingContactOption = {
  id: string;
  source: 'client' | 'lead';
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
};

function JobFormModal({ form, setForm, clients, leads, products, promotions, editingId, editingJob, onSave, onClose }: JobFormModalProps) {
  const [saving, setSaving] = useState(false);
  const [clientDropOpen, setClientDropOpen] = useState(false);
  const [debouncedClientQuery, setDebouncedClientQuery] = useState(form.clientSearchQuery);
  const clientSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedClientQuery(form.clientSearchQuery);
    }, 250);

    return () => clearTimeout(timer);
  }, [form.clientSearchQuery]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (clientSearchRef.current && !clientSearchRef.current.contains(e.target as Node)) {
        setClientDropOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isDesktop()) {
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const filteredContacts = useMemo<ExistingContactOption[]>(() => {
    const q = debouncedClientQuery.trim().toLowerCase();

    const options: ExistingContactOption[] = [
      ...clients.map((c) => ({ id: c.id, source: 'client' as const, name: c.name, phone: c.phone, email: c.email, address: c.address, notes: c.notes })),
      ...leads
        .filter((l) => (!l.clientName?.trim() && !l.clientPhone?.trim() ? false : true))
        .map((l) => ({ id: l.id, source: 'lead' as const, name: l.clientName, phone: l.clientPhone, email: l.clientEmail, address: l.clientAddress, notes: l.notes })),
    ];

    const deduped = new Map<string, ExistingContactOption>();
    for (const option of options) {
      const key = `${option.name.toLowerCase()}|${option.phone}|${(option.email || '').toLowerCase()}`;
      if (!deduped.has(key) || option.source === 'client') {
        deduped.set(key, option);
      }
    }

    const list = Array.from(deduped.values());
    if (!q) return list.slice(0, 8);

    return list.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.email || '').toLowerCase().includes(q) || (c.address || '').toLowerCase().includes(q)).slice(0, 8);
  }, [clients, leads, debouncedClientQuery]);

  const set = (key: keyof JobForm, val: unknown) => setForm((p) => ({ ...p, [key]: val }));

  const selectContact = (c: ExistingContactOption) => {
    setForm((p) => ({
      ...p,
      clientSearchQuery: c.name,
      clientId: c.source === 'client' ? c.id : '',
      clientName: c.name,
      clientPhone: c.phone,
      clientEmail: c.email || '',
      clientAddress: c.address || '',
      title: p.title.trim() ? p.title : `Quote for ${c.name}`,
      notes: p.notes.trim() ? p.notes : c.notes || '',
      saveAsClient: false,
    }));
    setClientDropOpen(false);
  };

  const addLineItem = () => setForm((p) => ({ ...p, lineItems: [...p.lineItems, newLineItem()] }));

  const updateLineItem = (key: string, field: keyof LineItemForm, val: string) => {
    setForm((p) => ({ ...p, lineItems: p.lineItems.map((li) => (li._key === key ? { ...li, [field]: val } : li)) }));
  };

  const handleSelectMaterial = (key: string, product: Product) => {
    setForm((p) => ({
      ...p,
      lineItems: p.lineItems.map((li) => {
        if (li._key !== key) return li;

        const next: LineItemForm = {
          ...li,
          materialId: product.id,
          materialName: product.name,
        };

        if (li.pricingMode === 'sqft' && typeof product.pricePerSqFt === 'number') {
          next.pricePerSqFt = product.pricePerSqFt.toString();
        }
        if (li.pricingMode === 'sheet' && typeof product.pricePerSheet === 'number') {
          next.pricePerSheet = product.pricePerSheet.toString();
        }

        return next;
      }),
    }));
  };

  const removeLineItem = (key: string) => {
    setForm((p) => ({ ...p, lineItems: p.lineItems.filter((li) => li._key !== key) }));
  };

  const previewLineItems: JobLineItem[] = form.lineItems.map((li, i) => {
    const item: JobLineItem = {
      id: li._key || `item-${i}`,
      description: li.description,
      serviceType: li.serviceType,
      lineTotal: calcLineTotal(li),
      materialId: li.materialId || undefined,
      materialName: li.materialName || undefined,
    };
    if (li.pricingMode === 'sqft') {
      item.sqft = parseFloat(li.sqft) || 0;
      item.pricePerSqFt = parseFloat(li.pricePerSqFt) || 0;
    } else if (li.pricingMode === 'sheet') {
      item.sheets = parseFloat(li.sheets) || 0;
      item.pricePerSheet = parseFloat(li.pricePerSheet) || 0;
    } else if (li.pricingMode === 'unit') {
      item.quantity = parseFloat(li.quantity) || 1;
      item.unitPrice = parseFloat(li.unitPrice) || 0;
    }
    return item;
  });
  const comparableExistingLines = (editingJob?.lineItems ?? []).map((item) => ({
    ...item,
    lineTotal: item.originalLineTotalTTD ?? item.lineTotal,
  }));
  const keepAcceptedPrice = Boolean(editingJob && jobIsAcceptedOrLater(editingJob.status) && !form.useManualTotal && !jobLineItemsChanged(comparableExistingLines, previewLineItems));
  const promotionPreview = applyLineItemPromotions(previewLineItems, keepAcceptedPrice ? [] : promotions);
  const vat = parseFloat(form.vatPercent) || 0;
  const savedTotals = editingJob ? calculateJobTotals(editingJob) : null;
  const totals = calculateTotalsFromParts({
    subtotalBeforeDiscountTTD: form.useManualTotal ? parseFloat(form.manualTotal) || 0 : keepAcceptedPrice && savedTotals ? savedTotals.subtotalBeforeDiscountTTD : promotionPreview.subtotalBeforeDiscountTTD,
    discountAmountTTD: form.useManualTotal ? 0 : keepAcceptedPrice && savedTotals ? savedTotals.discountAmountTTD : promotionPreview.discountAmountTTD,
    vatPercent: vat,
  });
  const subtotal = totals.subtotalBeforeDiscountTTD;
  const vatAmount = totals.vatAmountTTD;
  const total = totals.totalTTD;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim()) {
      toast.error('Client name is required');
      return;
    }
    if (!form.clientPhone.trim()) {
      toast.error('Client phone is required');
      return;
    }
    if (!form.title.trim()) {
      toast.error('Job title is required');
      return;
    }
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-start justify-end bg-admin-overlay-bg backdrop-blur-sm'
      onMouseDown={(event) => {
        const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
        if (!isDesktop) return;
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className='h-full w-full max-w-3xl bg-admin-surface shadow-2xl flex flex-col overflow-hidden'>
        {/* Header */}
        <div className='flex items-center justify-between gap-3 px-6 py-4 border-b border-admin-border-subtle bg-admin-surface-2 shrink-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary text-lg'>{editingId ? 'Edit Job / Quote' : 'New Job / Quote'}</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>All amounts in TTD</p>
          </div>
          <div className='flex items-center gap-2'>
            <button
              type='submit'
              form='job-quote-form'
              disabled={saving}
              className='px-4 py-2 text-xs sm:text-sm font-semibold bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
            >
              {saving ? 'Saving…' : editingId ? 'Update' : 'Create Quote'}
            </button>
            <button onClick={onClose} className='p-2 hover:bg-admin-surface rounded-lg transition-colors'>
              <HiX size={18} className='text-admin-text-primary' />
            </button>
          </div>
        </div>

        <form id='job-quote-form' onSubmit={handleSubmit} className='flex-1 overflow-y-auto'>
          <div className='px-6 py-6 space-y-8'>
            {/* CLIENT */}
            <section>
              <h3 className='text-xs font-semibold uppercase tracking-wider text-admin-text-tertiary mb-4 pb-2 border-b border-admin-border-subtle'>Client Information</h3>
              <div className='mb-4' ref={clientSearchRef}>
                <label className='admin-label'>Search Existing Client</label>
                <div className='relative'>
                  <HiSearch className='absolute left-3 top-1/2 -translate-y-1/2 text-admin-text-tertiary' size={14} />
                  <input
                    type='text'
                    value={form.clientSearchQuery}
                    onChange={(e) => {
                      set('clientSearchQuery', e.target.value);
                      set('clientId', '');
                      setClientDropOpen(true);
                    }}
                    onFocus={() => setClientDropOpen(true)}
                    className='admin-input pl-8'
                    placeholder='Search by name, phone or email…'
                  />
                  {clientDropOpen && (
                    <div className='absolute top-full mt-1 left-0 right-0 bg-admin-surface border border-admin-border-subtle rounded-lg shadow-lg z-10 overflow-hidden'>
                      {debouncedClientQuery !== form.clientSearchQuery ? (
                        <p className='px-4 py-3 text-xs text-admin-text-muted'>Searching…</p>
                      ) : filteredContacts.length > 0 ? (
                        filteredContacts.map((c) => (
                          <button
                            key={`${c.source}-${c.id}`}
                            type='button'
                            className='w-full text-left px-4 py-2.5 hover:bg-admin-surface-hover transition-colors border-b border-admin-border-light last:border-0'
                            onClick={() => selectContact(c)}
                          >
                            <div className='flex items-center justify-between gap-2'>
                              <p className='text-sm font-semibold text-admin-text-primary'>{c.name}</p>
                              <span className={`text-[10px] uppercase tracking-wide font-semibold ${c.source === 'client' ? 'text-admin-accent-primary' : 'text-admin-accent-warning'}`}>
                                {c.source}
                              </span>
                            </div>
                            <p className='text-xs text-admin-text-muted'>
                              {c.phone}
                              {c.email ? ` · ${c.email}` : ''}
                            </p>
                          </button>
                        ))
                      ) : (
                        <p className='px-4 py-3 text-xs text-admin-text-muted'>No matching clients or leads found.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div>
                  <label className='admin-label'>Name *</label>
                  <input type='text' value={form.clientName} onChange={(e) => set('clientName', e.target.value)} required className='admin-input' placeholder='Full name' />
                </div>
                <div>
                  <label className='admin-label'>Phone *</label>
                  <input type='tel' value={form.clientPhone} onChange={(e) => set('clientPhone', e.target.value)} required className='admin-input' placeholder='+1 868 000 0000' />
                </div>
                <div>
                  <label className='admin-label'>Email</label>
                  <input type='email' value={form.clientEmail} onChange={(e) => set('clientEmail', e.target.value)} className='admin-input' placeholder='email@example.com' />
                </div>
                <div>
                  <label className='admin-label'>Address</label>
                  <input type='text' value={form.clientAddress} onChange={(e) => set('clientAddress', e.target.value)} className='admin-input' placeholder='Street address' />
                </div>
              </div>

              {!form.clientId && (
                <label className='flex items-center gap-2 mt-3 text-sm text-admin-text-secondary cursor-pointer select-none'>
                  <input type='checkbox' checked={form.saveAsClient} onChange={(e) => set('saveAsClient', e.target.checked)} className='rounded' />
                  Save as new client record
                </label>
              )}
            </section>

            {/* JOB DETAILS */}
            <section>
              <h3 className='text-xs font-semibold uppercase tracking-wider text-admin-text-tertiary mb-4 pb-2 border-b border-admin-border-subtle'>Job Details</h3>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div className='sm:col-span-2'>
                  <label className='admin-label'>Job Title *</label>
                  <input type='text' value={form.title} onChange={(e) => set('title', e.target.value)} required className='admin-input' placeholder='e.g. Kitchen granite top — 3 bed villa' />
                </div>
                <div>
                  <label className='admin-label'>Status</label>
                  <select value={form.status} onChange={(e) => set('status', e.target.value as JobStatus)} className='admin-input'>
                    {JOB_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='admin-label'>Payment Terms</label>
                  <select value={form.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value as JobForm['paymentTerms'])} className='admin-input'>
                    <option value='fifty_down_completion'>50% down, 50% on completion</option>
                    <option value='on_completion'>Payment on completion</option>
                  </select>
                </div>
                <div className='sm:col-span-2'>
                  <label className='admin-label'>Notes (shown on quote/invoice)</label>
                  <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} className='admin-input resize-none' placeholder='Client-facing notes…' />
                </div>
              </div>
            </section>

            {/* LINE ITEMS */}
            <section>
              <div className='flex items-center justify-between mb-4 pb-2 border-b border-admin-border-subtle'>
                <h3 className='text-xs font-semibold uppercase tracking-wider text-admin-text-tertiary'>Line Items</h3>
                <button
                  type='button'
                  onClick={addLineItem}
                  className='flex items-center gap-1.5 text-xs font-semibold text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'
                >
                  <HiPlus size={13} /> Add Item
                </button>
              </div>

              {form.lineItems.length === 0 ? (
                <button
                  type='button'
                  onClick={addLineItem}
                  className='w-full py-8 border-2 border-dashed border-admin-border rounded-xl text-admin-text-muted hover:text-admin-accent-primary hover:border-admin-accent-primary transition-colors text-sm'
                >
                  + Add first line item
                </button>
              ) : (
                <div className='space-y-3'>
                  {form.lineItems.map((li, idx) => (
                    <LineItemRow
                      key={li._key}
                      item={li}
                      products={products}
                      index={idx}
                      canRemove={form.lineItems.length > 1}
                      onChange={(field, val) => updateLineItem(li._key, field as keyof LineItemForm, val)}
                      onSelectMaterial={(product) => handleSelectMaterial(li._key, product)}
                      onRemove={() => removeLineItem(li._key)}
                    />
                  ))}
                </div>
              )}

              <div className='mt-4 p-4 bg-admin-surface-2 rounded-xl border border-admin-border-subtle'>
                <label className='flex items-center gap-2 text-sm text-admin-text-secondary cursor-pointer mb-3 select-none'>
                  <input type='checkbox' checked={form.useManualTotal} onChange={(e) => set('useManualTotal', e.target.checked)} className='rounded' />
                  Set total amount manually (for jobs where line item prices are TBD or bundled)
                </label>
                {form.useManualTotal && (
                  <div className='space-y-1'>
                    <div className='flex items-center gap-2'>
                      <span className='text-sm text-admin-text-secondary'>TTD</span>
                      <input type='number' min='0' step='0.01' value={form.manualTotal} onChange={(e) => set('manualTotal', e.target.value)} className='admin-input max-w-50' placeholder='0.00' />
                    </div>
                    <p className='text-xs text-admin-text-muted'>Amount before VAT</p>
                  </div>
                )}
              </div>
            </section>

            {/* TOTALS */}
            <section>
              <h3 className='text-xs font-semibold uppercase tracking-wider text-admin-text-tertiary mb-4 pb-2 border-b border-admin-border-subtle'>Totals & VAT</h3>
              <div className='mb-4'>
                <label className='admin-label'>VAT</label>
                <select value={form.vatPercent} onChange={(e) => set('vatPercent', e.target.value)} className='admin-input w-48'>
                  <option value='0'>No VAT (0%)</option>
                  <option value='12.5'>VAT 12.5% (TT)</option>
                </select>
              </div>
              <div className='bg-admin-surface-2 rounded-xl border border-admin-border-subtle p-5 space-y-2.5'>
                <div className='flex justify-between text-sm'>
                  <span className='text-admin-text-secondary'>Subtotal</span>
                  <span className='font-medium text-admin-text-primary'>{fmtTTD(subtotal)}</span>
                </div>
                {totals.discountAmountTTD > 0 && (
                  <div className='flex justify-between text-sm'>
                    <span className='text-admin-text-secondary'>Discount</span>
                    <span className='text-admin-text-primary'>- {fmtTTD(totals.discountAmountTTD)}</span>
                  </div>
                )}
                {vat > 0 && (
                  <div className='flex justify-between text-sm'>
                    <span className='text-admin-text-secondary'>VAT ({vat}%)</span>
                    <span className='text-admin-text-primary'>{fmtTTD(vatAmount)}</span>
                  </div>
                )}
                <div className='flex justify-between text-lg font-bold border-t border-admin-border-subtle pt-3 mt-1'>
                  <span className='text-admin-text-primary'>Total</span>
                  <span className='text-admin-accent-primary'>{fmtTTD(total)}</span>
                </div>
              </div>
            </section>
          </div>

          {/* Footer actions */}
          <div className='sticky bottom-0 px-6 py-4 border-t border-admin-border-subtle bg-admin-surface-2 flex items-center justify-end gap-3 shrink-0'>
            <button type='button' onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
              Cancel
            </button>
            <button
              type='submit'
              disabled={saving}
              className='px-6 py-2.5 text-sm font-semibold bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
            >
              {saving ? 'Saving…' : editingId ? 'Update Job' : 'Create Job / Quote'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Line Item Row ────────────────────────────────────────────────────────────

interface LineItemRowProps {
  item: LineItemForm;
  products: Product[];
  index: number;
  canRemove: boolean;
  onChange: (field: string, val: string) => void;
  onSelectMaterial: (product: Product) => void;
  onRemove: () => void;
}

function LineItemRow({ item, products, index, canRemove, onChange, onSelectMaterial, onRemove }: LineItemRowProps) {
  const [expanded, setExpanded] = useState(true);
  const [materialDropOpen, setMaterialDropOpen] = useState(false);
  const [debouncedMaterialQuery, setDebouncedMaterialQuery] = useState(item.materialName || '');
  const materialSearchRef = useRef<HTMLDivElement>(null);
  const lineTotal = calcLineTotal(item);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMaterialQuery(item.materialName || '');
    }, 250);

    return () => clearTimeout(timer);
  }, [item.materialName]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (materialSearchRef.current && !materialSearchRef.current.contains(e.target as Node)) {
        setMaterialDropOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredProducts = useMemo(() => {
    const q = debouncedMaterialQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 8);

    return products.filter((p) => p.name.toLowerCase().includes(q) || p.materialType.toLowerCase().includes(q) || (p.categories || []).some((c) => c.toLowerCase().includes(q))).slice(0, 8);
  }, [products, debouncedMaterialQuery]);

  const applyPricingMode = (mode: PricingMode) => {
    onChange('pricingMode', mode);

    if (!item.materialId) return;
    const selected = products.find((p) => p.id === item.materialId);
    if (!selected) return;

    if (mode === 'sqft' && typeof selected.pricePerSqFt === 'number') {
      onChange('pricePerSqFt', selected.pricePerSqFt.toString());
    }
    if (mode === 'sheet' && typeof selected.pricePerSheet === 'number') {
      onChange('pricePerSheet', selected.pricePerSheet.toString());
    }
  };

  return (
    <div className='border border-admin-border-subtle rounded-xl overflow-hidden'>
      {/* Collapsed header */}
      <div className='flex items-center gap-3 px-4 py-3 bg-admin-surface-2 cursor-pointer select-none' onClick={() => setExpanded((v) => !v)}>
        <span className='w-6 h-6 rounded-full bg-admin-accent-primary/10 text-admin-accent-primary text-xs font-bold flex items-center justify-center shrink-0'>{index + 1}</span>
        <span className='flex-1 text-sm font-medium text-admin-text-primary truncate'>{item.description || <em className='text-admin-text-muted not-italic font-normal'>No description yet</em>}</span>
        <span className='text-sm font-semibold text-admin-text-primary shrink-0'>
          {item.pricingMode === 'none' ? <span className='text-admin-text-muted italic text-xs font-normal'>Price TBD</span> : fmtTTD(lineTotal)}
        </span>
        <div className='flex items-center gap-1 shrink-0'>
          {expanded ? <HiChevronUp size={14} className='text-admin-text-tertiary' /> : <HiChevronDown size={14} className='text-admin-text-tertiary' />}
          {canRemove && (
            <button
              type='button'
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className='p-1 hover:bg-admin-accent-danger-light rounded transition-colors ml-1'
              title='Remove item'
            >
              <HiX size={12} className='text-admin-accent-danger' />
            </button>
          )}
        </div>
      </div>

      {/* Expanded fields */}
      {expanded && (
        <div className='px-4 py-4 space-y-4 bg-admin-surface'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div className='sm:col-span-2'>
              <label className='admin-label'>Description *</label>
              <input type='text' value={item.description} onChange={(e) => onChange('description', e.target.value)} className='admin-input' placeholder='e.g. Granite kitchen top — 4.2 sq ft' />
            </div>
            <div>
              <label className='admin-label'>Service Type</label>
              <select value={item.serviceType} onChange={(e) => onChange('serviceType', e.target.value)} className='admin-input'>
                {SERVICE_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className='admin-label'>Material (optional)</label>
              <div className='relative' ref={materialSearchRef}>
                <input
                  type='text'
                  value={item.materialName}
                  onChange={(e) => {
                    onChange('materialName', e.target.value);
                    onChange('materialId', '');
                    setMaterialDropOpen(true);
                  }}
                  onFocus={() => setMaterialDropOpen(true)}
                  className='admin-input'
                  placeholder='Search product by name or material…'
                />
                {materialDropOpen && (
                  <div className='absolute top-full mt-1 left-0 right-0 bg-admin-surface border border-admin-border-subtle rounded-lg shadow-lg z-10 overflow-hidden max-h-56 overflow-y-auto'>
                    {debouncedMaterialQuery !== item.materialName ? (
                      <p className='px-4 py-3 text-xs text-admin-text-muted'>Searching…</p>
                    ) : filteredProducts.length > 0 ? (
                      filteredProducts.map((p) => (
                        <button
                          key={p.id}
                          type='button'
                          className='w-full text-left px-4 py-2.5 hover:bg-admin-surface-hover transition-colors border-b border-admin-border-light last:border-0'
                          onClick={() => {
                            onSelectMaterial(p);
                            setMaterialDropOpen(false);
                          }}
                        >
                          <p className='text-sm font-semibold text-admin-text-primary'>{p.name}</p>
                          <p className='text-xs text-admin-text-muted'>
                            {p.materialType}
                            {typeof p.pricePerSqFt === 'number' ? ` · Sq Ft ${fmtTTD(p.pricePerSqFt)}` : ''}
                            {typeof p.pricePerSheet === 'number' ? ` · Sheet ${fmtTTD(p.pricePerSheet)}` : ''}
                          </p>
                        </button>
                      ))
                    ) : (
                      <p className='px-4 py-3 text-xs text-admin-text-muted'>No matching materials found.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pricing mode selector */}
          <div>
            <label className='admin-label'>Pricing Method</label>
            <div className='flex gap-2 flex-wrap'>
              {[
                { mode: 'sqft', label: 'Per Sq Ft' },
                { mode: 'sheet', label: 'Per Sheet' },
                { mode: 'unit', label: 'Per Unit / Item' },
                { mode: 'none', label: 'Price TBD' },
              ].map(({ mode, label }) => (
                <button
                  key={mode}
                  type='button'
                  onClick={() => applyPricingMode(mode as PricingMode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${item.pricingMode === mode ? 'bg-admin-accent-primary text-white border-admin-accent-primary' : 'bg-admin-surface border-admin-border-subtle text-admin-text-secondary hover:text-admin-text-primary'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Pricing inputs */}
          {item.pricingMode === 'sqft' && (
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='admin-label'>Square Feet</label>
                <input type='number' min='0' step='0.01' value={item.sqft} onChange={(e) => onChange('sqft', e.target.value)} className='admin-input' placeholder='0.00' />
              </div>
              <div>
                <label className='admin-label'>Price per Sq Ft (TTD)</label>
                <input type='number' min='0' step='0.01' value={item.pricePerSqFt} onChange={(e) => onChange('pricePerSqFt', e.target.value)} className='admin-input' placeholder='0.00' />
              </div>
            </div>
          )}
          {item.pricingMode === 'sheet' && (
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='admin-label'>Number of Sheets</label>
                <input type='number' min='0' step='0.5' value={item.sheets} onChange={(e) => onChange('sheets', e.target.value)} className='admin-input' placeholder='0' />
              </div>
              <div>
                <label className='admin-label'>Price per Sheet (TTD)</label>
                <input type='number' min='0' step='0.01' value={item.pricePerSheet} onChange={(e) => onChange('pricePerSheet', e.target.value)} className='admin-input' placeholder='0.00' />
              </div>
            </div>
          )}
          {item.pricingMode === 'unit' && (
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='admin-label'>Quantity</label>
                <input type='number' min='0' step='1' value={item.quantity} onChange={(e) => onChange('quantity', e.target.value)} className='admin-input' placeholder='1' />
              </div>
              <div>
                <label className='admin-label'>Unit Price (TTD)</label>
                <input type='number' min='0' step='0.01' value={item.unitPrice} onChange={(e) => onChange('unitPrice', e.target.value)} className='admin-input' placeholder='0.00' />
              </div>
            </div>
          )}
          {item.pricingMode === 'none' && (
            <p className='text-xs text-admin-text-muted italic px-3 py-2 bg-admin-surface-2 rounded-lg'>
              No price assigned — this item will be included in the quote without a specific cost. Use the manual total override if needed.
            </p>
          )}

          {item.pricingMode !== 'none' && lineTotal > 0 && (
            <div className='text-right text-sm'>
              <span className='text-admin-text-secondary'>Line total: </span>
              <span className='font-bold text-admin-text-primary'>{fmtTTD(lineTotal)}</span>
            </div>
          )}

          <div>
            <label className='admin-label'>Item Notes (optional)</label>
            <input type='text' value={item.notes} onChange={(e) => onChange('notes', e.target.value)} className='admin-input' placeholder='e.g. Includes edge profiling' />
          </div>
        </div>
      )}
    </div>
  );
}
