'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { cancelInvoice, createInvoiceFromJob, deleteInvoice, getInvoiceSourceJobs, getInvoices, getInvoiceStats, recordInvoicePayment, saveInvoiceDetails } from '@/lib/firestore';
import { cancelInvoiceWarning, nothingLeftToInvoiceMessage, remainingPaymentToMarkPaid } from '@/lib/jobBilling';
import { ttDateInput, ttDateInputToMs } from '@/lib/ttDates';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import { invoiceShareMessage, sharePdf } from '@/lib/sharePdf';
import { FaWhatsapp } from 'react-icons/fa';
import type { Invoice, InvoiceStatus, PaymentMethod } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiChevronDown, HiEye, HiDownload, HiSearch } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, CACHE_KEYS } from '@/lib/adminCache';

const INVOICE_STATUS_OPTIONS: Array<{ value: InvoiceStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'issued', label: 'Issued' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'partial', label: 'Partial' },
  { value: 'cancelled', label: 'Cancelled' },
];

const INVOICE_STATUS_BADGE_STYLES: Record<InvoiceStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  issued: 'bg-blue-100 text-blue-700 border-blue-200',
  partial: 'bg-amber-100 text-amber-700 border-amber-200',
  overdue: 'bg-rose-100 text-rose-700 border-rose-200',
  paid: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cancelled: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

const PAYMENT_METHODS: PaymentMethod[] = ['bank-transfer', 'cash', 'check', 'card', 'other'];

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  'bank-transfer': 'Bank Transfer',
  cash: 'Cash',
  check: 'Check',
  card: 'Card',
  other: 'Other',
};

function fmtTTD(n?: number) {
  if (!n) return 'TTD 0.00';
  return 'TTD ' + n.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function sanitizeFilenamePart(value: string) {
  return value
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildInvoicePdfFilename(invoice: Invoice) {
  const client = sanitizeFilenamePart(invoice.clientName || 'Client');
  const number = sanitizeFilenamePart(invoice.invoiceNumber || 'Invoice');
  const created = ttDateInput(invoice.createdAt || invoice.issuedAt || Date.now());
  return `${client} - ${number} - ${created}.pdf`;
}

interface InvoiceSourceOption {
  id: string;
  jobNumber: string;
  clientName: string;
  title: string;
  status: string;
  totalTTD: number;
  paidTTD: number;
  balanceTTD: number;
  openInvoiceNumbers: string[];
}

interface InvoiceFormState {
  status: InvoiceStatus;
  sourceSearchQuery: string;
  linkedJobId: string;
  issuedAt: string;
  dueAt: string;
  paymentTerms: string;
  notes: string;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentNowAmountTTD: string;
  paymentNowDate: string;
}

function emptyForm(): InvoiceFormState {
  return {
    status: 'draft',
    sourceSearchQuery: '',
    linkedJobId: '',
    issuedAt: ttDateInput(),
    dueAt: ttDateInput(Date.now() + 30 * 24 * 60 * 60 * 1000),
    paymentTerms: 'Net 30',
    notes: '',
    paymentMethod: 'bank-transfer',
    paymentReference: '',
    paymentNowAmountTTD: '',
    paymentNowDate: ttDateInput(),
  };
}

export default function AdminInvoicesPage() {
  return (
    <AdminShell title='Invoices'>
      <InvoicesContent />
    </AdminShell>
  );
}

function InvoicesContent() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => getCache<Invoice[]>(CACHE_KEYS.INVOICES) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.INVOICES));
  const [formOpen, setFormOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<InvoiceStatus | ''>('');
  const [sourceOptions, setSourceOptions] = useState<InvoiceSourceOption[]>([]);
  const [form, setForm] = useState<InvoiceFormState>(emptyForm());
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [paidPrompt, setPaidPrompt] = useState<Invoice | null>(null);
  const [paidMethod, setPaidMethod] = useState<PaymentMethod>('bank-transfer');
  const [paidDate, setPaidDate] = useState(() => ttDateInput());
  const [paidReference, setPaidReference] = useState('');

  const [stats, setStats] = useState({
    totalIssued: 0,
    totalPaid: 0,
    overdue: 0,
    pendingPayment: 0,
    avgPaymentTime: 0,
  });

  const loadInvoices = async (force = false) => {
    if (!force) {
      const cached = getCache<Invoice[]>(CACHE_KEYS.INVOICES);
      if (cached) {
        setInvoices(cached);
        setLoading(false);
      }
    }

    setLoading(true);
    try {
      const [invoiceData, invoiceStats, sourceJobs] = await Promise.all([getInvoices(), getInvoiceStats(), getInvoiceSourceJobs()]);
      const sorted = invoiceData.sort((a, b) => b.issuedAt - a.issuedAt);
      setInvoices(sorted);
      setStats(invoiceStats);
      setSourceOptions(
        sourceJobs.map((entry) => ({
          id: entry.job.id,
          jobNumber: entry.job.jobNumber,
          clientName: entry.job.clientName,
          title: entry.job.title,
          status: entry.job.status,
          totalTTD: entry.job.totalAmountTTD,
          paidTTD: entry.totalPaidTTD,
          balanceTTD: entry.balanceRemainingTTD,
          openInvoiceNumbers: entry.openInvoiceNumbers,
        })),
      );
      setCache(CACHE_KEYS.INVOICES, sorted);
      setCache(CACHE_KEYS.INVOICE_STATS, invoiceStats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (filterStatus && inv.status !== filterStatus) return false;
      return true;
    });
  }, [invoices, filterStatus]);

  const columns = useMemo<ColumnDef<Invoice>[]>(
    () => [
      {
        id: 'invoiceNumber',
        accessorKey: 'invoiceNumber',
        header: 'Invoice #',
        cell: ({ row }) => <span className='font-semibold text-admin-text-primary'>{row.original.invoiceNumber}</span>,
      },
      {
        id: 'clientName',
        accessorKey: 'clientName',
        header: 'Client',
        cell: ({ row }) => <span className='text-admin-text-secondary'>{row.original.clientName}</span>,
      },
      {
        id: 'amounts',
        header: 'Amounts',
        cell: ({ row }) => (
          <div>
            <p className='font-medium text-admin-text-primary'>{fmtTTD(row.original.totalTTD)}</p>
            <p className='text-xs text-admin-text-muted'>Paid: {fmtTTD(row.original.amountPaidTTD)}</p>
            <p className='text-xs text-admin-text-muted'>Balance: {fmtTTD(row.original.balanceRemainingTTD)}</p>
          </div>
        ),
      },
      {
        id: 'issuedAt',
        accessorKey: 'issuedAt',
        header: 'Issued',
        cell: ({ row }) => <span className='text-xs text-admin-text-muted'>{new Date(row.original.issuedAt).toLocaleDateString()}</span>,
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className='space-y-1.5'>
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${INVOICE_STATUS_BADGE_STYLES[row.original.status]}`}>
              {row.original.status}
            </span>
            <div className='relative w-max'>
              <select
                className='admin-input text-xs appearance-none pr-7 cursor-pointer'
                value={row.original.status}
                onChange={(e) => handleStatusChange(row.original, e.target.value as InvoiceStatus)}
                onClick={(e) => e.stopPropagation()}
              >
                {INVOICE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className='pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-admin-text-secondary'>
                <HiChevronDown size={11} />
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDetailOpen(row.original.id);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='View details'
            >
              <HiEye size={16} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                openEdit(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Edit'
            >
              <HiPencil size={16} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownloadPDF(row.original);
              }}
              disabled={downloadingInvoiceId === row.original.id}
              className={`p-1.5 rounded-lg transition-colors ${downloadingInvoiceId === row.original.id ? 'cursor-not-allowed opacity-60 bg-admin-surface-2' : 'hover:bg-admin-surface-2'}`}
              title={downloadingInvoiceId === row.original.id ? 'Generating PDF...' : 'Download PDF'}
            >
              <HiDownload size={16} className={`text-admin-text-muted ${downloadingInvoiceId === row.original.id ? '' : 'hover:text-admin-accent-primary'}`} />
            </button>
            {row.original.status !== 'draft' && row.original.status !== 'cancelled' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  void handleSendInvoice(row.original);
                }}
                disabled={downloadingInvoiceId === row.original.id}
                className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60'
                title='Send PDF on WhatsApp'
                aria-label='Send invoice PDF on WhatsApp'
              >
                <FaWhatsapp size={16} className='text-admin-text-muted hover:text-[#25D366]' />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(row.original.id);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Delete'
            >
              <HiTrash size={16} className='text-admin-text-muted hover:text-admin-accent-danger' />
            </button>
          </div>
        ),
      },
    ],
    [downloadingInvoiceId],
  );

  const openNew = () => {
    setForm(emptyForm());
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (invoice: Invoice) => {
    setForm({
      status: invoice.status,
      sourceSearchQuery: invoice.linkedJobId || '',
      linkedJobId: invoice.linkedJobId || '',
      issuedAt: ttDateInput(invoice.issuedAt),
      dueAt: ttDateInput(invoice.dueAt),
      paymentTerms: invoice.paymentTerms || 'Net 30',
      notes: invoice.notes || '',
      paymentMethod: invoice.paymentMethod || 'bank-transfer',
      paymentReference: invoice.paymentReference || '',
      paymentNowAmountTTD: '',
      paymentNowDate: ttDateInput(),
    });
    setEditingId(invoice.id);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const current = invoices.find((invoice) => invoice.id === editingId);
        const remaining = current ? remainingPaymentToMarkPaid(current) : 0;

        const payingNow = Number(form.paymentNowAmountTTD) > 0;

        if (form.status === 'cancelled') {
          if (payingNow) throw new Error('Clear the payment amount before cancelling this invoice.');
          if (current && current.status !== 'cancelled') {
            if (!confirm(cancelInvoiceWarning(current))) return;
            await cancelInvoice(editingId);
          }
        } else {
          await saveInvoiceDetails(editingId, {
            // A payment sets the status itself.
            status: form.status === 'paid' || payingNow ? current?.status : form.status,
            dueAt: ttDateInputToMs(form.dueAt),
            paymentTerms: form.paymentTerms,
            notes: form.notes,
          });
        }

        if (form.status === 'paid' && remaining > 0) {
          await recordInvoicePayment({
            invoiceId: editingId,
            amountTTD: remaining,
            paidAt: ttDateInputToMs(form.paymentNowDate),
            paymentMethod: form.paymentMethod,
            paymentReference: form.paymentReference || undefined,
          });
        } else if (payingNow) {
          await recordInvoicePayment({
            invoiceId: editingId,
            amountTTD: Number(form.paymentNowAmountTTD),
            paidAt: ttDateInputToMs(form.paymentNowDate),
            paymentMethod: form.paymentMethod,
            paymentReference: form.paymentReference || undefined,
          });
        }

        toast.success('Invoice updated successfully');
      } else {
        if (!form.linkedJobId) {
          toast.error('Please select a quote/job source.');
          return;
        }

        const selected = sourceOptions.find((option) => option.id === form.linkedJobId);
        if (!selected || selected.balanceTTD <= 0) {
          toast.error(nothingLeftToInvoiceMessage(selected?.openInvoiceNumbers ?? []));
          return;
        }
        const paymentNowAmountTTD = form.status === 'paid' ? selected.balanceTTD : Number(form.paymentNowAmountTTD) || 0;

        await createInvoiceFromJob({
          linkedJobId: form.linkedJobId,
          status: form.status === 'paid' ? 'issued' : form.status,
          issuedAt: ttDateInputToMs(form.issuedAt),
          dueAt: ttDateInputToMs(form.dueAt),
          paymentTerms: form.paymentTerms || undefined,
          notes: form.notes || undefined,
          paymentNowAmountTTD,
          paymentNowDate: ttDateInputToMs(form.paymentNowDate),
          paymentNowMethod: form.paymentMethod,
          paymentNowReference: form.paymentReference || undefined,
        });

        toast.success('Invoice created from selected quote/job');
      }

      closeModal();
      await loadInvoices(true);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to save invoice');
    }
  };

  const closeModal = () => {
    setIsClosing(true);
    setTimeout(() => {
      setFormOpen(false);
      setIsClosing(false);
    }, 250);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this invoice?')) return;
    try {
      await deleteInvoice(id);
      toast.success('Invoice deleted successfully');
      await loadInvoices(true);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to delete invoice');
    }
  };

  const handleStatusChange = async (invoice: Invoice, status: InvoiceStatus) => {
    if (status === 'paid') {
      const remaining = remainingPaymentToMarkPaid(invoice);
      if (remaining <= 0) {
        toast.success('Invoice is already paid');
        return;
      }
      setPaidMethod(invoice.paymentMethod || 'bank-transfer');
      setPaidDate(ttDateInput());
      setPaidReference(invoice.paymentReference || '');
      setPaidPrompt(invoice);
      return;
    }

    try {
      if (status === 'cancelled') {
        if (!confirm(cancelInvoiceWarning(invoice))) return;
        await cancelInvoice(invoice.id);
      } else {
        await saveInvoiceDetails(invoice.id, { status });
      }
      toast.success('Invoice status updated');
      await loadInvoices(true);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to update invoice status');
    }
  };

  const confirmMarkPaid = async () => {
    if (!paidPrompt) return;
    const remaining = remainingPaymentToMarkPaid(paidPrompt);
    try {
      await recordInvoicePayment({
        invoiceId: paidPrompt.id,
        amountTTD: remaining,
        paidAt: ttDateInputToMs(paidDate),
        paymentMethod: paidMethod,
        paymentReference: paidReference || undefined,
      });
      toast.success('Payment recorded');
      setPaidPrompt(null);
      await loadInvoices(true);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to record payment');
    }
  };

  /** Sends the invoice PDF from the phone: share sheet with the file, or WhatsApp after a download. */
  const handleSendInvoice = async (invoice: Invoice) => {
    if (invoice.status === 'draft' || invoice.status === 'cancelled') {
      toast.error('Only an issued invoice can be sent to a customer.');
      return;
    }
    if (downloadingInvoiceId === invoice.id) return;
    setDownloadingInvoiceId(invoice.id);
    try {
      const headers = await getFirebaseAuthHeaders();
      const response = await fetch(`/api/admin/invoices/${invoice.id}/pdf`, { headers });
      if (!response.ok) throw new Error(`Invoice PDF failed (${response.status})`);
      const outcome = await sharePdf(await response.blob(), buildInvoicePdfFilename(invoice), {
        phone: invoice.clientPhone || '',
        message: invoiceShareMessage(invoice.clientName, invoice.invoiceNumber),
        title: `Invoice ${invoice.invoiceNumber}`,
      });
      if (outcome === 'whatsapp') toast.success('PDF downloaded. Attach it in the WhatsApp chat that opened.');
    } catch (err) {
      console.error('Invoice share failed:', err);
      toast.error('Could not prepare the invoice PDF');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const handleDownloadPDF = async (invoice: Invoice) => {
    if (downloadingInvoiceId === invoice.id) return;

    setDownloadingInvoiceId(invoice.id);
    try {
      const headers = await getFirebaseAuthHeaders();
      const response = await fetch(`/api/admin/invoices/${invoice.id}/pdf`, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`Invoice PDF download failed (${response.status})`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = buildInvoicePdfFilename(invoice);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Invoice downloaded');
    } catch (err) {
      console.error('PDF failed:', err);
      toast.error('Failed to download invoice');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Invoices</h1>
          <p className='text-admin-text-secondary text-sm'>Invoice accepted+ quotes/jobs, track payments, and auto-close on settlement.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Invoice
        </button>
      </div>

      <div className='grid grid-cols-2 sm:grid-cols-5 gap-4'>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Total Issued</p>
          <p className='text-3xl font-semibold text-admin-accent-primary mt-2'>{stats.totalIssued}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Paid</p>
          <p className='text-3xl font-semibold text-admin-accent-success mt-2'>{fmtTTD(stats.totalPaid)}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Overdue</p>
          <p className='text-3xl font-semibold text-admin-accent-danger mt-2'>{fmtTTD(stats.overdue)}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Pending</p>
          <p className='text-3xl font-semibold text-admin-accent-warning mt-2'>{fmtTTD(stats.pendingPayment)}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Avg Pay Time</p>
          <p className='text-3xl font-semibold text-admin-accent-info mt-2'>{stats.avgPaymentTime} days</p>
        </div>
      </div>

      <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-4'>
        <div className='relative'>
          <select className='admin-input w-full appearance-none pr-8 cursor-pointer' value={filterStatus} onChange={(e) => setFilterStatus((e.target.value as InvoiceStatus) || '')}>
            <option value=''>All Statuses</option>
            {INVOICE_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-text-secondary'>
            <HiChevronDown size={13} />
          </div>
        </div>
      </div>

      {loading ? (
        <AdminTableSkeleton columns={6} />
      ) : (
        <AdminDataTable
          columns={columns}
          data={filteredInvoices}
          searchColumn='clientName'
          searchPlaceholder='Search by client name, invoice # or status…'
          pageSize={15}
          emptyState={
            <div className='flex flex-col items-center gap-3'>
              <p className='text-admin-text-muted text-sm'>No invoices found.</p>
              <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                Create your first invoice ?
              </button>
            </div>
          }
        />
      )}

      {detailOpen && (
        <DetailModal
          invoice={invoices.find((i) => i.id === detailOpen)!}
          onClose={() => setDetailOpen(null)}
          onStatusChange={(status) => {
            const invoice = invoices.find((i) => i.id === detailOpen)!;
            handleStatusChange(invoice, status);
            setDetailOpen(null);
          }}
        />
      )}

      {formOpen && <EditModal form={form} setForm={setForm} onSave={handleSave} onClose={closeModal} isClosing={isClosing} sourceOptions={sourceOptions} editingId={editingId} />}

      {paidPrompt && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-admin-overlay-bg backdrop-blur-md p-4'>
          <div className='w-full max-w-md bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg p-6 space-y-4'>
            <h2 className='font-semibold text-admin-text-primary'>Record payment for {paidPrompt.invoiceNumber}</h2>
            <p className='text-sm text-admin-text-secondary'>This will record the remaining balance of {fmtTTD(remainingPaymentToMarkPaid(paidPrompt))}.</p>
            <div>
              <label className='admin-label'>Payment method</label>
              <select value={paidMethod} onChange={(e) => setPaidMethod(e.target.value as PaymentMethod)} className='admin-input'>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className='admin-label'>Payment date</label>
              <input type='date' value={paidDate} onChange={(e) => setPaidDate(e.target.value)} className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Payment reference</label>
              <input type='text' value={paidReference} onChange={(e) => setPaidReference(e.target.value)} className='admin-input' placeholder='Receipt/check/bank ref' />
            </div>
            <div className='flex justify-end gap-3 pt-2'>
              <button type='button' onClick={() => setPaidPrompt(null)} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary'>
                Cancel
              </button>
              <button type='button' onClick={confirmMarkPaid} className='px-4 py-2 text-sm font-semibold bg-admin-accent-primary text-white rounded-lg'>
                Record payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailModal({ invoice, onClose, onStatusChange }: { invoice: Invoice; onClose: () => void; onStatusChange: (status: InvoiceStatus) => void }) {
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4'>
      <div className='animate-modal-panel w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg'>
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>{invoice.invoiceNumber}</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Invoice details</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <div className='px-6 py-6 space-y-4 max-h-[60vh] overflow-y-auto'>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Client</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>{invoice.clientName}</p>
            </div>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Amounts</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>Total: {fmtTTD(invoice.totalTTD)}</p>
              <p className='text-xs text-admin-text-muted'>Paid: {fmtTTD(invoice.amountPaidTTD)}</p>
              <p className='text-xs text-admin-text-muted'>Balance: {fmtTTD(invoice.balanceRemainingTTD)}</p>
            </div>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Status</p>
              <select value={invoice.status} onChange={(e) => onStatusChange(e.target.value as InvoiceStatus)} className='admin-input w-full text-xs mt-1'>
                {INVOICE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Issued Date</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>{new Date(invoice.issuedAt).toLocaleDateString()}</p>
            </div>
          </div>
          {(invoice.paymentHistory ?? []).length > 0 && (
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase mb-2'>Payment History</p>
              <div className='space-y-2'>
                {(invoice.paymentHistory ?? []).map((payment, idx) => (
                  <div key={`${payment.paidAt}-${idx}`} className='rounded-lg bg-admin-surface-2 p-3 text-sm text-admin-text-primary'>
                    <p>
                      {new Date(payment.paidAt).toLocaleDateString()} • {fmtTTD(payment.amountTTD)} • {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                    </p>
                    {payment.paymentReference ? <p className='text-xs text-admin-text-muted'>Ref: {payment.paymentReference}</p> : null}
                  </div>
                ))}
              </div>
            </div>
          )}
          {invoice.notes && (
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase mb-2'>Notes</p>
              <p className='text-sm text-admin-text-primary bg-admin-surface-2 p-3 rounded-lg'>{invoice.notes}</p>
            </div>
          )}
        </div>
        <div className='flex items-center justify-end gap-3 px-6 py-4 border-t border-admin-border-subtle bg-admin-surface-2'>
          <button onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({
  form,
  setForm,
  onSave,
  onClose,
  isClosing,
  sourceOptions,
  editingId,
}: {
  form: InvoiceFormState;
  setForm: React.Dispatch<React.SetStateAction<InvoiceFormState>>;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  isClosing: boolean;
  sourceOptions: InvoiceSourceOption[];
  editingId: string | null;
}) {
  const [sourceOpen, setSourceOpen] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const filteredSourceOptions = sourceOptions.filter((option) => {
    const q = (form.sourceSearchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return option.jobNumber.toLowerCase().includes(q) || option.clientName.toLowerCase().includes(q) || option.title.toLowerCase().includes(q);
  });

  const selectedSource = sourceOptions.find((option) => option.id === form.linkedJobId);

  const handleSelectSource = (option: InvoiceSourceOption) => {
    setForm((prev) => ({
      ...prev,
      linkedJobId: option.id,
      sourceSearchQuery: `#${option.jobNumber} • ${option.clientName}`,
    }));
    setSourceOpen(false);
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4 ${isClosing ? 'animate-modal-backdrop-out' : ''}`}>
      <div
        className={`w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg max-h-[90vh] overflow-y-auto ${isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'}`}
      >
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 sticky top-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>{editingId ? 'Edit Invoice' : 'New Invoice'}</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>in_progress: work underway • completed: work done, may still be unpaid • paid: fully settled</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>

        <form onSubmit={onSave} className='px-6 py-6 space-y-4'>
          {!editingId && (
            <div>
              <label className='admin-label'>Source Quote / Job *</label>
              <div className='relative'>
                <HiSearch size={14} className='absolute left-3 top-1/2 -translate-y-1/2 text-admin-text-muted' />
                <input
                  type='text'
                  name='sourceSearchQuery'
                  value={form.sourceSearchQuery}
                  onChange={(e) => {
                    handleChange(e);
                    setSourceOpen(true);
                  }}
                  onFocus={() => setSourceOpen(true)}
                  className='admin-input pl-8'
                  placeholder='Search by job #, client, title…'
                  required
                />
              </div>
              {sourceOpen && (
                <div className='mt-2 max-h-56 overflow-y-auto rounded-lg border border-admin-border-subtle bg-admin-surface shadow-lg'>
                  {filteredSourceOptions.length > 0 ? (
                    filteredSourceOptions.map((option) => (
                      <button
                        key={option.id}
                        type='button'
                        onClick={() => handleSelectSource(option)}
                        className='w-full px-4 py-3 text-left hover:bg-admin-surface-2 border-b border-admin-border-subtle last:border-b-0'
                      >
                        <p className='text-sm font-semibold text-admin-text-primary'>
                          #{option.jobNumber} • {option.clientName}
                        </p>
                        <p className='text-xs text-admin-text-muted'>
                          {option.title} • {option.status.replace('_', ' ')} • Total {fmtTTD(option.totalTTD)} • Paid {fmtTTD(option.paidTTD)} • Balance {fmtTTD(option.balanceTTD)}
                        </p>
                      </button>
                    ))
                  ) : (
                    <p className='px-4 py-3 text-xs text-admin-text-muted'>No eligible quote/job found.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {selectedSource && !editingId && (
            <div className='rounded-lg border border-admin-border-subtle bg-admin-surface-2 p-3'>
              <p className='text-sm text-admin-text-primary'>
                Selected source:{' '}
                <span className='font-semibold'>
                  #{selectedSource.jobNumber} • {selectedSource.clientName}
                </span>
              </p>
              <p className='text-xs text-admin-text-muted mt-1'>
                Previously paid: {fmtTTD(selectedSource.paidTTD)} • Remaining balance: {fmtTTD(selectedSource.balanceTTD)}
              </p>
              {selectedSource.balanceTTD <= 0 && <p className='text-xs text-admin-accent-danger mt-1'>{nothingLeftToInvoiceMessage(selectedSource.openInvoiceNumbers)}</p>}
            </div>
          )}

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='admin-label'>Status *</label>
              <select name='status' value={form.status} onChange={handleChange} required className='admin-input'>
                {INVOICE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className='admin-label'>Issued Date *</label>
              <input type='date' name='issuedAt' value={form.issuedAt} onChange={handleChange} required className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Due Date *</label>
              <input type='date' name='dueAt' value={form.dueAt} onChange={handleChange} required className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Payment Terms</label>
              <input type='text' name='paymentTerms' value={form.paymentTerms} onChange={handleChange} className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Payment Now (TTD)</label>
              <input type='number' name='paymentNowAmountTTD' value={form.paymentNowAmountTTD} onChange={handleChange} className='admin-input' step='0.01' min='0' placeholder='0.00' />
            </div>
            <div>
              <label className='admin-label'>Payment Date</label>
              <input type='date' name='paymentNowDate' value={form.paymentNowDate} onChange={handleChange} className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Payment Method</label>
              <select name='paymentMethod' value={form.paymentMethod} onChange={handleChange} className='admin-input'>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className='admin-label'>Payment Reference</label>
              <input type='text' name='paymentReference' value={form.paymentReference} onChange={handleChange} className='admin-input' placeholder='Receipt/check/bank ref' />
            </div>
          </div>

          <div>
            <label className='admin-label'>Notes</label>
            <textarea name='notes' value={form.notes} onChange={handleChange} rows={3} className='admin-input resize-none' placeholder='Additional notes…' />
          </div>

          <div className='flex items-center justify-end gap-3 pt-4 border-t border-admin-border-subtle'>
            <button type='button' onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
              Cancel
            </button>
            <button type='submit' className='px-6 py-2 text-sm font-semibold bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary-hover transition-colors'>
              {editingId ? 'Update Invoice' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
