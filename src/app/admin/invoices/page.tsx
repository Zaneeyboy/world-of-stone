'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import { pdf } from '@react-pdf/renderer';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { getInvoices, getInvoiceStats, updateInvoice, deleteInvoice, getInvoiceById } from '@/lib/firestore';
import { InvoiceDocument } from '@/lib/invoicePdf';
import type { Invoice, InvoiceStatus, PaymentMethod, InvoiceLineItem } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiChevronDown, HiEye, HiDownload } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, CACHE_KEYS } from '@/lib/adminCache';

const INVOICE_STATUS_OPTIONS: Array<{ value: InvoiceStatus; label: string; color: string }> = [
  { value: 'draft', label: 'Draft', color: 'bg-gray-500' },
  { value: 'issued', label: 'Issued', color: 'bg-blue-500' },
  { value: 'paid', label: 'Paid', color: 'bg-green-500' },
  { value: 'overdue', label: 'Overdue', color: 'bg-red-500' },
  { value: 'partial', label: 'Partial', color: 'bg-yellow-500' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-gray-600' },
];

const PAYMENT_METHODS: PaymentMethod[] = ['bank-transfer', 'cash', 'check', 'card', 'other'];

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  'bank-transfer': 'Bank Transfer',
  cash: 'Cash',
  check: 'Check',
  card: 'Card',
  other: 'Other',
};

const TTD_USD = Number(process.env.NEXT_PUBLIC_TTD_USD_RATE) || 6.78;

function fmtTTD(n?: number) {
  if (!n) return 'TTD 0.00';
  return 'TTD ' + n.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

  const [form, setForm] = useState({
    clientName: '',
    clientPhone: '',
    clientEmail: '',
    clientAddress: '',
    clientVAT: '',
    invoiceNumber: '',
    status: 'draft' as InvoiceStatus,
    issuedAt: new Date().toISOString().split('T')[0],
    dueAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    paidAt: '',
    subtotalTTD: '',
    taxAmount: '',
    discountAmount: '',
    totalTTD: '',
    paymentMethod: 'bank-transfer' as PaymentMethod,
    paymentReference: '',
    paymentTerms: 'Net 30',
    notes: '',
    linkedJobId: '',
    linkedProjectId: '',
    lineItems: [] as InvoiceLineItem[],
  });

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
        return;
      }
    }
    setLoading(true);
    try {
      const data = await getInvoices();
      const sorted = data.sort((a, b) => b.issuedAt - a.issuedAt);
      const invoiceStats = await getInvoiceStats();
      setInvoices(sorted);
      setStats(invoiceStats);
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
        id: 'totalTTD',
        accessorKey: 'totalTTD',
        header: 'Amount',
        cell: ({ row }) => <span className='font-medium text-admin-text-primary'>{fmtTTD(row.original.totalTTD)}</span>,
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
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Download PDF'
            >
              <HiDownload size={16} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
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
    [],
  );

  const openNew = () => {
    setForm({
      clientName: '',
      clientPhone: '',
      clientEmail: '',
      clientAddress: '',
      clientVAT: '',
      invoiceNumber: '',
      status: 'draft',
      issuedAt: new Date().toISOString().split('T')[0],
      dueAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      paidAt: '',
      subtotalTTD: '',
      taxAmount: '',
      discountAmount: '',
      totalTTD: '',
      paymentMethod: 'bank-transfer',
      paymentReference: '',
      paymentTerms: 'Net 30',
      notes: '',
      linkedJobId: '',
      linkedProjectId: '',
      lineItems: [],
    });
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (invoice: Invoice) => {
    setForm({
      clientName: invoice.clientName,
      clientPhone: invoice.clientPhone,
      clientEmail: invoice.clientEmail || '',
      clientAddress: invoice.clientAddress || '',
      clientVAT: invoice.clientVAT || '',
      invoiceNumber: invoice.invoiceNumber,
      status: invoice.status,
      issuedAt: new Date(invoice.issuedAt).toISOString().split('T')[0],
      dueAt: new Date(invoice.dueAt).toISOString().split('T')[0],
      paidAt: invoice.paidAt ? new Date(invoice.paidAt).toISOString().split('T')[0] : '',
      subtotalTTD: invoice.subtotalTTD.toString(),
      taxAmount: invoice.taxAmount?.toString() || '',
      discountAmount: invoice.discountAmount?.toString() || '',
      totalTTD: invoice.totalTTD.toString(),
      paymentMethod: invoice.paymentMethod || 'bank-transfer',
      paymentReference: invoice.paymentReference || '',
      paymentTerms: invoice.paymentTerms || 'Net 30',
      notes: invoice.notes || '',
      linkedJobId: invoice.linkedJobId || '',
      linkedProjectId: invoice.linkedProjectId || '',
      lineItems: invoice.lineItems,
    });
    setEditingId(invoice.id);
    setFormOpen(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        clientName: form.clientName,
        clientPhone: form.clientPhone,
        clientEmail: form.clientEmail || undefined,
        clientAddress: form.clientAddress || undefined,
        clientVAT: form.clientVAT || undefined,
        status: form.status as InvoiceStatus,
        issuedAt: new Date(form.issuedAt).getTime(),
        dueAt: new Date(form.dueAt).getTime(),
        paidAt: form.paidAt ? new Date(form.paidAt).getTime() : undefined,
        subtotalTTD: Number(form.subtotalTTD),
        taxAmount: form.taxAmount ? Number(form.taxAmount) : undefined,
        discountAmount: form.discountAmount ? Number(form.discountAmount) : undefined,
        totalTTD: Number(form.totalTTD),
        paymentMethod: form.paymentMethod as PaymentMethod,
        paymentReference: form.paymentReference || undefined,
        paymentTerms: form.paymentTerms || undefined,
        notes: form.notes || undefined,
        linkedJobId: form.linkedJobId || undefined,
        linkedProjectId: form.linkedProjectId || undefined,
        lineItems: form.lineItems,
      };

      if (editingId) {
        await updateInvoice(editingId, data);
        toast.success('Invoice updated successfully');
      }

      closeModal();
      await loadInvoices(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save invoice');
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
      toast.error('Failed to delete invoice');
    }
  };

  const handleStatusChange = async (invoice: Invoice, status: InvoiceStatus) => {
    try {
      const update: any = { status };
      if (status === 'paid' && !invoice.paidAt) {
        update.paidAt = Date.now();
      }
      await updateInvoice(invoice.id, update);
      toast.success('Invoice status updated');
      await loadInvoices(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update invoice status');
    }
  };

  const handleDownloadPDF = async (invoice: Invoice) => {
    try {
      const doc = <InvoiceDocument invoice={invoice} />;
      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Invoice downloaded');
    } catch (err) {
      console.error('PDF failed:', err);
      toast.error('Failed to download invoice');
    }
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Invoices</h1>
          <p className='text-admin-text-secondary text-sm'>Create, manage, and track customer invoices.</p>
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
          <p className='text-3xl font-semibold text-admin-accent-success mt-2'>{stats.totalPaid}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Overdue</p>
          <p className='text-3xl font-semibold text-admin-accent-danger mt-2'>{stats.overdue}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Pending</p>
          <p className='text-3xl font-semibold text-admin-accent-warning mt-2'>{stats.pendingPayment}</p>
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
                Create your first invoice →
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

      {formOpen && <EditModal form={form} setForm={setForm} onSave={handleSave} onClose={closeModal} isClosing={isClosing} />}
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
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Amount</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>TTD {invoice.totalTTD.toFixed(2)}</p>
            </div>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Status</p>
              <select value={invoice.status} onChange={(e) => onStatusChange(e.target.value as InvoiceStatus)} className='admin-input w-full text-xs mt-1'>
                <option value='draft'>Draft</option>
                <option value='issued'>Issued</option>
                <option value='paid'>Paid</option>
                <option value='overdue'>Overdue</option>
                <option value='partial'>Partial</option>
                <option value='cancelled'>Cancelled</option>
              </select>
            </div>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Issued Date</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>{new Date(invoice.issuedAt).toLocaleDateString()}</p>
            </div>
          </div>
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

function EditModal({ form, setForm, onSave, onClose, isClosing }: { form: any; setForm: (form: any) => void; onSave: (e: React.FormEvent) => void; onClose: () => void; isClosing: boolean }) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4 ${isClosing ? 'animate-modal-backdrop-out' : ''}`}>
      <div
        className={`w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg max-h-[90vh] overflow-y-auto ${isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'}`}
      >
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 sticky top-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>New Invoice</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Create a new invoice</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <form onSubmit={onSave} className='px-6 py-6 space-y-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='admin-label'>Invoice Number *</label>
              <input type='text' name='invoiceNumber' value={form.invoiceNumber} onChange={handleChange} required className='admin-input' placeholder='INV-001' />
            </div>
            <div>
              <label className='admin-label'>Client Name *</label>
              <input type='text' name='clientName' value={form.clientName} onChange={handleChange} required className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Phone</label>
              <input type='tel' name='clientPhone' value={form.clientPhone} onChange={handleChange} className='admin-input' />
            </div>
            <div>
              <label className='admin-label'>Email</label>
              <input type='email' name='clientEmail' value={form.clientEmail} onChange={handleChange} className='admin-input' />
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
              <label className='admin-label'>Subtotal (TTD) *</label>
              <input type='number' name='subtotalTTD' value={form.subtotalTTD} onChange={handleChange} required className='admin-input' step='0.01' />
            </div>
            <div>
              <label className='admin-label'>Total (TTD) *</label>
              <input type='number' name='totalTTD' value={form.totalTTD} onChange={handleChange} required className='admin-input' step='0.01' />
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
              Save Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
