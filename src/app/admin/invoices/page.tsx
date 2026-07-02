'use client';

import { useEffect, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import AdminShell from '@/components/admin/AdminShell';
import { getInvoices, getInvoiceStats, updateInvoice, deleteInvoice, getInvoiceById } from '@/lib/firestore';
import { InvoiceDocument } from '@/lib/invoicePdf';
import type { Invoice, InvoiceStatus, PaymentMethod, InvoiceLineItem } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiSearch, HiChevronDown, HiEye, HiDownload } from 'react-icons/hi';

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

function fmtUSD(n?: number) {
  if (!n) return 'USD 0.00';
  const usd = n / TTD_USD;
  return 'USD ' + usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function FormSelect({ name, value, onChange, children }: { name: string; value: string; onChange: React.ChangeEventHandler<HTMLSelectElement>; children: React.ReactNode }) {
  return (
    <div className='relative'>
      <select name={name} value={value} onChange={onChange} className='admin-input appearance-none pr-10 cursor-pointer'>
        {children}
      </select>
      <div className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted'>
        <HiChevronDown size={15} />
      </div>
    </div>
  );
}

export default function AdminInvoicesPage() {
  return (
    <AdminShell title='Invoices'>
      <InvoicesContent />
    </AdminShell>
  );
}

function InvoicesContent() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState<string | null>(null);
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

  // Filters & search
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<InvoiceStatus | ''>('');

  // Stats
  const [stats, setStats] = useState({
    totalIssued: 0,
    totalPaid: 0,
    overdue: 0,
    pendingPayment: 0,
    avgPaymentTime: 0,
  });

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const data = await getInvoices();
      setInvoices(data.sort((a, b) => b.issuedAt - a.issuedAt));

      const invoiceStats = await getInvoiceStats();
      setStats(invoiceStats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  // Derived filtered list
  const filteredInvoices = invoices.filter((inv) => {
    if (search) {
      const searchLower = search.toLowerCase();
      if (!inv.clientName.toLowerCase().includes(searchLower) && !inv.invoiceNumber.toLowerCase().includes(searchLower)) {
        return false;
      }
    }
    if (filterStatus && inv.status !== filterStatus) return false;
    return true;
  });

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
      }

      setFormOpen(false);
      await loadInvoices();
    } catch (err) {
      console.error(err);
      alert('Failed to save invoice. Check console.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this invoice? This cannot be undone.')) return;
    try {
      await deleteInvoice(id);
      await loadInvoices();
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (invoice: Invoice, status: InvoiceStatus) => {
    try {
      const update: any = { status };
      if (status === 'paid' && !invoice.paidAt) {
        update.paidAt = Date.now();
      }
      await updateInvoice(invoice.id, update);
      await loadInvoices();
    } catch (err) {
      console.error(err);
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
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('Failed to generate PDF. Check console for details.');
    }
  };

  return (
    <div className='max-w-7xl mx-auto px-6 py-8'>
      {/* Page header */}
      <div className='flex items-center justify-between mb-8'>
        <p className='text-foreground-muted text-sm'>Create, manage, and track customer invoices.</p>
        <button onClick={openNew} className='flex items-center gap-2 px-4 py-2 bg-gold text-background text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors'>
          <HiPlus size={14} />
          New Invoice
        </button>
      </div>

      {/* Statistics Dashboard */}
      <div className='grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8'>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Total Issued</p>
          <p className='text-3xl font-display font-semibold text-gold mt-1'>{stats.totalIssued}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Paid</p>
          <p className='text-3xl font-display font-semibold text-green-400 mt-1'>{stats.totalPaid}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Overdue</p>
          <p className='text-3xl font-display font-semibold text-red-400 mt-1'>{stats.overdue}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Pending</p>
          <p className='text-3xl font-display font-semibold text-yellow-400 mt-1'>{stats.pendingPayment}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Avg Pay Time</p>
          <p className='text-3xl font-display font-semibold text-purple-400 mt-1'>{stats.avgPaymentTime}d</p>
        </div>
      </div>

      {/* Filters */}
      <div className='flex flex-wrap gap-3 mb-6'>
        <div className='flex-1 min-w-[200px] relative'>
          <HiSearch className='absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted' size={15} />
          <input type='text' placeholder='Search by client name or invoice #…' value={search} onChange={(e) => setSearch(e.target.value)} className='admin-input pl-10 w-full' />
        </div>
        <FormSelect name='status' value={filterStatus} onChange={(e) => setFilterStatus((e.target.value as InvoiceStatus) || '')}>
          <option value=''>All Statuses</option>
          {INVOICE_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </FormSelect>
      </div>

      {/* Invoices Table */}
      <div className='bg-surface border border-border/60 rounded-2xl overflow-hidden'>
        {loading ? (
          <div className='px-6 py-8 text-center text-foreground-muted'>Loading invoices…</div>
        ) : filteredInvoices.length === 0 ? (
          <div className='px-6 py-8 text-center text-foreground-muted'>No invoices found.</div>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='border-b border-border/60 bg-background/30'>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Invoice #</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Client</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Amount</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Issued</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Status</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Actions</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-border/40'>
                {filteredInvoices.map((invoice) => (
                  <tr key={invoice.id} className='hover:bg-background/30 transition-colors'>
                    <td className='px-6 py-4 font-semibold font-mono text-gold'>{invoice.invoiceNumber}</td>
                    <td className='px-6 py-4'>
                      <p className='font-semibold'>{invoice.clientName}</p>
                      <p className='text-xs text-foreground-muted'>{invoice.clientPhone}</p>
                    </td>
                    <td className='px-6 py-4'>
                      <p className='font-semibold'>{fmtTTD(invoice.totalTTD)}</p>
                      <p className='text-xs text-foreground-muted'>{fmtUSD(invoice.totalTTD)}</p>
                    </td>
                    <td className='px-6 py-4 text-xs text-foreground-muted'>{new Date(invoice.issuedAt).toLocaleDateString()}</td>
                    <td className='px-6 py-4'>
                      <FormSelect name={`status-${invoice.id}`} value={invoice.status} onChange={(e) => handleStatusChange(invoice, e.target.value as InvoiceStatus)}>
                        {INVOICE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </FormSelect>
                    </td>
                    <td className='px-6 py-4'>
                      <div className='flex items-center gap-2'>
                        <button onClick={() => setDetailOpen(invoice.id)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='View details'>
                          <HiEye size={16} className='text-foreground-muted hover:text-gold' />
                        </button>
                        <button onClick={() => handleDownloadPDF(invoice)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='Download PDF'>
                          <HiDownload size={16} className='text-foreground-muted hover:text-gold' />
                        </button>
                        <button onClick={() => openEdit(invoice)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='Edit'>
                          <HiPencil size={16} className='text-foreground-muted hover:text-gold' />
                        </button>
                        <button onClick={() => handleDelete(invoice.id)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='Delete'>
                          <HiTrash size={16} className='text-foreground-muted hover:text-red-400' />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailOpen && (
        <div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/85 backdrop-blur-md p-4'>
          <DetailModal
            invoice={invoices.find((inv) => inv.id === detailOpen)!}
            onClose={() => setDetailOpen(null)}
            onStatusChange={(status) => {
              const invoice = invoices.find((inv) => inv.id === detailOpen)!;
              handleStatusChange(invoice, status);
              setDetailOpen(null);
            }}
            onDownloadPDF={() => {
              const invoice = invoices.find((inv) => inv.id === detailOpen)!;
              handleDownloadPDF(invoice);
            }}
          />
        </div>
      )}

      {/* Edit/Create Modal */}
      {formOpen && (
        <div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/85 backdrop-blur-md p-4'>
          <div className='w-full max-w-2xl bg-surface border border-border/60 my-8 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden'>
            {/* Gold shimmer line */}
            <div className='h-px bg-linear-to-r from-transparent via-gold/40 to-transparent' />

            {/* Modal header */}
            <div className='flex items-center justify-between px-6 py-5 border-b border-border/60 bg-linear-to-br from-surface to-background/50'>
              <div>
                <h2 className='font-display text-xl font-semibold'>{editingId ? 'Edit Invoice' : 'New Invoice'}</h2>
                <p className='text-xs text-foreground-muted mt-0.5'>Create and manage invoice details and payment tracking.</p>
              </div>
              <button
                onClick={() => setFormOpen(false)}
                className='w-9 h-9 flex items-center justify-center text-foreground-muted hover:text-foreground bg-white/5 hover:bg-white/10 rounded-xl transition-all'
              >
                <HiX size={17} />
              </button>
            </div>

            <form onSubmit={handleSave} className='divide-y divide-border/50'>
              {/* Client Details */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Client Information</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>Client Name *</label>
                    <input name='clientName' value={form.clientName} onChange={handleChange} required className='admin-input' placeholder='John Doe' />
                  </div>
                  <div>
                    <label className='admin-label'>Phone *</label>
                    <input name='clientPhone' value={form.clientPhone} onChange={handleChange} required className='admin-input' placeholder='+1-555-0100' />
                  </div>
                  <div>
                    <label className='admin-label'>Email</label>
                    <input name='clientEmail' type='email' value={form.clientEmail} onChange={handleChange} className='admin-input' placeholder='john@example.com' />
                  </div>
                  <div>
                    <label className='admin-label'>Address</label>
                    <input name='clientAddress' value={form.clientAddress} onChange={handleChange} className='admin-input' placeholder='123 Main St' />
                  </div>
                  <div>
                    <label className='admin-label'>VAT/Tax ID</label>
                    <input name='clientVAT' value={form.clientVAT} onChange={handleChange} className='admin-input' placeholder='TT-ABC-123' />
                  </div>
                </div>
              </div>

              {/* Invoice Details */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Invoice Information</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div>
                    <label className='admin-label'>Invoice Number *</label>
                    <input name='invoiceNumber' value={form.invoiceNumber} onChange={handleChange} required className='admin-input' placeholder='INV-2026-001' />
                  </div>
                  <div>
                    <label className='admin-label'>Status *</label>
                    <FormSelect name='status' value={form.status} onChange={handleChange}>
                      {INVOICE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </FormSelect>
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
                    <label className='admin-label'>Paid Date (if applicable)</label>
                    <input type='date' name='paidAt' value={form.paidAt} onChange={handleChange} className='admin-input' />
                  </div>
                  <div>
                    <label className='admin-label'>Payment Terms</label>
                    <input name='paymentTerms' value={form.paymentTerms} onChange={handleChange} className='admin-input' placeholder='Net 30' />
                  </div>
                </div>
              </div>

              {/* Amounts */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Invoice Amounts (TTD)</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4'>
                  <div>
                    <label className='admin-label'>Subtotal *</label>
                    <input type='number' name='subtotalTTD' value={form.subtotalTTD} onChange={handleChange} required className='admin-input' placeholder='10000' />
                  </div>
                  <div>
                    <label className='admin-label'>Tax/VAT</label>
                    <input type='number' name='taxAmount' value={form.taxAmount} onChange={handleChange} className='admin-input' placeholder='1250' />
                  </div>
                  <div>
                    <label className='admin-label'>Discount</label>
                    <input type='number' name='discountAmount' value={form.discountAmount} onChange={handleChange} className='admin-input' placeholder='0' />
                  </div>
                  <div>
                    <label className='admin-label'>Total *</label>
                    <input type='number' name='totalTTD' value={form.totalTTD} onChange={handleChange} required className='admin-input' placeholder='11250' />
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Payment Details</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div>
                    <label className='admin-label'>Payment Method</label>
                    <FormSelect name='paymentMethod' value={form.paymentMethod} onChange={handleChange}>
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {PAYMENT_METHOD_LABELS[m]}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                  <div>
                    <label className='admin-label'>Payment Reference</label>
                    <input name='paymentReference' value={form.paymentReference} onChange={handleChange} className='admin-input' placeholder='Bank ref or check #' />
                  </div>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>Notes</label>
                    <textarea name='notes' value={form.notes} onChange={handleChange} rows={2} className='admin-input resize-none' placeholder='Additional notes about this invoice…' />
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className='px-6 py-4 flex items-center justify-end gap-3 bg-background/50'>
                <button type='button' onClick={() => setFormOpen(false)} className='px-4 py-2 text-sm rounded-lg border border-border/60 hover:bg-white/5 transition-colors'>
                  Cancel
                </button>
                <button type='submit' className='px-4 py-2 text-sm font-semibold bg-gold text-background rounded-lg hover:bg-gold-light transition-colors'>
                  Save Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailModal({ invoice, onClose, onStatusChange, onDownloadPDF }: { invoice: Invoice; onClose: () => void; onStatusChange: (status: InvoiceStatus) => void; onDownloadPDF: () => void }) {
  return (
    <div className='w-full max-w-2xl bg-surface border border-border/60 my-8 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden'>
      {/* Gold shimmer line */}
      <div className='h-px bg-linear-to-r from-transparent via-gold/40 to-transparent' />

      {/* Modal header */}
      <div className='flex items-center justify-between px-6 py-5 border-b border-border/60 bg-linear-to-br from-surface to-background/50'>
        <div>
          <h2 className='font-display text-xl font-semibold'>{invoice.invoiceNumber}</h2>
          <p className='text-xs text-foreground-muted mt-0.5'>Invoice details and payment status</p>
        </div>
        <button onClick={onClose} className='w-9 h-9 flex items-center justify-center text-foreground-muted hover:text-foreground bg-white/5 hover:bg-white/10 rounded-xl transition-all'>
          <HiX size={17} />
        </button>
      </div>

      <div className='px-6 py-6 space-y-6 max-h-[70vh] overflow-y-auto'>
        {/* Client Information */}
        <div>
          <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Client Information</p>
          <div className='bg-white/2 rounded-xl p-4 space-y-2'>
            <div className='flex justify-between'>
              <span className='text-foreground-muted'>Name:</span>
              <span>{invoice.clientName}</span>
            </div>
            <div className='flex justify-between'>
              <span className='text-foreground-muted'>Phone:</span>
              <span>{invoice.clientPhone}</span>
            </div>
            {invoice.clientEmail && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Email:</span>
                <span>{invoice.clientEmail}</span>
              </div>
            )}
            {invoice.clientAddress && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Address:</span>
                <span>{invoice.clientAddress}</span>
              </div>
            )}
          </div>
        </div>

        {/* Invoice Dates & Status */}
        <div>
          <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Invoice Status</p>
          <div className='bg-white/2 rounded-xl p-4 space-y-4'>
            <div>
              <label className='admin-label mb-2 block'>Status</label>
              <div className='relative'>
                <select value={invoice.status} onChange={(e) => onStatusChange(e.target.value as InvoiceStatus)} className='admin-input appearance-none pr-10 cursor-pointer'>
                  {INVOICE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted'>
                  <HiChevronDown size={15} />
                </div>
              </div>
            </div>
            <div className='space-y-2 text-sm'>
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Issued:</span>
                <span>{new Date(invoice.issuedAt).toLocaleDateString()}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Due:</span>
                <span>{new Date(invoice.dueAt).toLocaleDateString()}</span>
              </div>
              {invoice.paidAt && (
                <div className='flex justify-between'>
                  <span className='text-foreground-muted'>Paid:</span>
                  <span>{new Date(invoice.paidAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Financial Summary */}
        <div>
          <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Financial Summary</p>
          <div className='bg-white/2 rounded-xl p-4 space-y-2 text-sm'>
            <div className='flex justify-between'>
              <span className='text-foreground-muted'>Subtotal:</span>
              <span>{fmtTTD(invoice.subtotalTTD)}</span>
            </div>
            {invoice.taxAmount && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Tax:</span>
                <span>{fmtTTD(invoice.taxAmount)}</span>
              </div>
            )}
            {invoice.discountAmount && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Discount:</span>
                <span>-{fmtTTD(invoice.discountAmount)}</span>
              </div>
            )}
            <div className='border-t border-border/40 pt-2 flex justify-between font-semibold'>
              <span>Total:</span>
              <span className='text-gold'>{fmtTTD(invoice.totalTTD)}</span>
            </div>
            <div className='flex justify-between text-xs'>
              <span className='text-foreground-muted'>USD:</span>
              <span className='text-foreground-muted'>{fmtUSD(invoice.totalTTD)}</span>
            </div>
          </div>
        </div>

        {/* Payment Details */}
        {invoice.paymentMethod && (
          <div>
            <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Payment Details</p>
            <div className='bg-white/2 rounded-xl p-4 space-y-2 text-sm'>
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Method:</span>
                <span>{PAYMENT_METHOD_LABELS[invoice.paymentMethod]}</span>
              </div>
              {invoice.paymentReference && (
                <div className='flex justify-between'>
                  <span className='text-foreground-muted'>Reference:</span>
                  <span className='font-mono'>{invoice.paymentReference}</span>
                </div>
              )}
              {invoice.paymentTerms && (
                <div className='flex justify-between'>
                  <span className='text-foreground-muted'>Terms:</span>
                  <span>{invoice.paymentTerms}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className='px-6 py-4 border-t border-border/60 bg-background/50 flex items-center justify-between'>
        <button onClick={onDownloadPDF} className='flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gold hover:bg-gold/10 rounded-lg transition-colors'>
          <HiDownload size={14} />
          Download PDF
        </button>
        <button onClick={onClose} className='px-4 py-2 text-sm font-semibold bg-gold text-background rounded-lg hover:bg-gold-light transition-colors'>
          Close
        </button>
      </div>
    </div>
  );
}
