'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import { getLeads, updateLead, deleteLead, getLeadConversionStats } from '@/lib/firestore';
import type { Lead, LeadStatus, LeadSource } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiSearch, HiChevronDown, HiEye } from 'react-icons/hi';

type FormData = Omit<Lead, 'id' | 'createdAt'>;

const LEAD_STATUS_OPTIONS: Array<{ value: LeadStatus; label: string; color: string }> = [
  { value: 'new', label: 'New', color: 'bg-blue-500' },
  { value: 'contacted', label: 'Contacted', color: 'bg-yellow-500' },
  { value: 'quoted', label: 'Quoted', color: 'bg-purple-500' },
  { value: 'won', label: 'Won', color: 'bg-green-500' },
  { value: 'lost', label: 'Lost', color: 'bg-red-500' },
];

const LEAD_SOURCE_OPTIONS: LeadSource[] = ['product-page', 'quote-form', 'contact-form', 'whatsapp', 'website-interaction'];

const SOURCE_LABELS: Record<LeadSource, string> = {
  'product-page': 'Product Page',
  'quote-form': 'Quote Form',
  'contact-form': 'Contact Form',
  whatsapp: 'WhatsApp',
  'website-interaction': 'Website Interaction',
};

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

export default function AdminLeadsPage() {
  return (
    <AdminShell title='Leads'>
      <LeadsContent />
    </AdminShell>
  );
}

function LeadsContent() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    clientCompany: '',
    clientAddress: '',
    productIds: [],
    materialTypes: [],
    categories: [],
    source: 'website-interaction',
    sourceUrl: '',
    referrer: '',
    status: 'new',
    nextActionDate: undefined,
    notes: '',
    linkedJobIds: [],
    linkedProjectIds: [],
    tags: [],
    estimatedLifetimeValue: undefined,
  });

  // Filters & search
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<LeadStatus | ''>('');
  const [filterSource, setFilterSource] = useState<LeadSource | ''>('');

  // Stats
  const [stats, setStats] = useState({
    totalLeads: 0,
    newLeads: 0,
    quoted: 0,
    won: 0,
    conversionRate: 0,
    leadsBySource: {} as Record<LeadSource, number>,
  });

  const loadLeads = async () => {
    setLoading(true);
    try {
      const data = await getLeads();
      setLeads(data.sort((a, b) => b.createdAt - a.createdAt));

      const conversionStats = await getLeadConversionStats();
      setStats(conversionStats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  // Derived filtered list
  const filteredLeads = leads.filter((l) => {
    if (search) {
      const searchLower = search.toLowerCase();
      if (!l.clientName.toLowerCase().includes(searchLower) && !l.clientPhone.includes(searchLower) && !l.clientEmail?.toLowerCase().includes(searchLower)) {
        return false;
      }
    }
    if (filterStatus && l.status !== filterStatus) return false;
    if (filterSource && l.source !== filterSource) return false;
    return true;
  });

  const openNew = () => {
    setForm({
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      clientCompany: '',
      clientAddress: '',
      productIds: [],
      materialTypes: [],
      categories: [],
      source: 'website-interaction',
      sourceUrl: '',
      referrer: '',
      status: 'new',
      nextActionDate: undefined,
      notes: '',
      linkedJobIds: [],
      linkedProjectIds: [],
      tags: [],
      estimatedLifetimeValue: undefined,
    });
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setForm({
      clientName: lead.clientName,
      clientEmail: lead.clientEmail || '',
      clientPhone: lead.clientPhone,
      clientCompany: lead.clientCompany || '',
      clientAddress: lead.clientAddress || '',
      productIds: lead.productIds,
      materialTypes: lead.materialTypes,
      categories: lead.categories,
      source: lead.source,
      sourceUrl: lead.sourceUrl || '',
      referrer: lead.referrer || '',
      status: lead.status,
      nextActionDate: lead.nextActionDate,
      notes: lead.notes || '',
      linkedJobIds: lead.linkedJobIds || [],
      linkedProjectIds: lead.linkedProjectIds || [],
      tags: lead.tags,
      estimatedLifetimeValue: lead.estimatedLifetimeValue,
    });
    setEditingId(lead.id);
    setFormOpen(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateLead(editingId, form);
      } else {
        // Create logic would go here if needed
        // For now, just close
      }
      setFormOpen(false);
      await loadLeads();
    } catch (err) {
      console.error(err);
      alert('Failed to save lead. Check console.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this lead? This cannot be undone.')) return;
    try {
      await deleteLead(id);
      await loadLeads();
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (lead: Lead, status: LeadStatus) => {
    try {
      await updateLead(lead.id, { status });
      await loadLeads();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className='max-w-7xl mx-auto px-6 py-8'>
      {/* Page header */}
      <div className='flex items-center justify-between mb-8'>
        <p className='text-foreground-muted text-sm'>Track and manage all customer leads and inquiries.</p>
        <button onClick={openNew} className='flex items-center gap-2 px-4 py-2 bg-gold text-background text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors'>
          <HiPlus size={14} />
          New Lead
        </button>
      </div>

      {/* Statistics Dashboard */}
      <div className='grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8'>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Total Leads</p>
          <p className='text-3xl font-display font-semibold text-gold mt-1'>{stats.totalLeads}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>New</p>
          <p className='text-3xl font-display font-semibold text-blue-400 mt-1'>{stats.newLeads}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Quoted</p>
          <p className='text-3xl font-display font-semibold text-purple-400 mt-1'>{stats.quoted}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Won</p>
          <p className='text-3xl font-display font-semibold text-green-400 mt-1'>{stats.won}</p>
        </div>
        <div className='bg-surface border border-border/60 rounded-2xl p-4'>
          <p className='text-foreground-muted text-xs uppercase tracking-wider'>Conversion Rate</p>
          <p className='text-3xl font-display font-semibold text-gold mt-1'>{stats.conversionRate.toFixed(1)}%</p>
        </div>
      </div>

      {/* Filters */}
      <div className='flex flex-wrap gap-3 mb-6'>
        <div className='flex-1 min-w-[200px] relative'>
          <HiSearch className='absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted' size={15} />
          <input type='text' placeholder='Search by name, phone, or email…' value={search} onChange={(e) => setSearch(e.target.value)} className='admin-input pl-10 w-full' />
        </div>
        <FormSelect name='status' value={filterStatus} onChange={(e) => setFilterStatus((e.target.value as LeadStatus) || '')}>
          <option value=''>All Statuses</option>
          {LEAD_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </FormSelect>
        <FormSelect name='source' value={filterSource} onChange={(e) => setFilterSource((e.target.value as LeadSource) || '')}>
          <option value=''>All Sources</option>
          {LEAD_SOURCE_OPTIONS.map((src) => (
            <option key={src} value={src}>
              {SOURCE_LABELS[src]}
            </option>
          ))}
        </FormSelect>
      </div>

      {/* Leads Table */}
      <div className='bg-surface border border-border/60 rounded-2xl overflow-hidden'>
        {loading ? (
          <div className='px-6 py-8 text-center text-foreground-muted'>Loading leads…</div>
        ) : filteredLeads.length === 0 ? (
          <div className='px-6 py-8 text-center text-foreground-muted'>No leads found.</div>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='border-b border-border/60 bg-background/30'>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Client</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Contact</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Source</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Status</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Created</th>
                  <th className='px-6 py-3 text-left font-semibold text-xs uppercase tracking-wider text-foreground-muted'>Actions</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-border/40'>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className='hover:bg-background/30 transition-colors'>
                    <td className='px-6 py-4'>
                      <p className='font-semibold'>{lead.clientName}</p>
                      {lead.clientCompany && <p className='text-xs text-foreground-muted'>{lead.clientCompany}</p>}
                    </td>
                    <td className='px-6 py-4'>
                      <p className='text-sm'>{lead.clientPhone}</p>
                      {lead.clientEmail && <p className='text-xs text-foreground-muted truncate'>{lead.clientEmail}</p>}
                    </td>
                    <td className='px-6 py-4'>
                      <p className='text-xs text-foreground-muted'>{SOURCE_LABELS[lead.source]}</p>
                    </td>
                    <td className='px-6 py-4'>
                      <FormSelect name={`status-${lead.id}`} value={lead.status} onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}>
                        {LEAD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </FormSelect>
                    </td>
                    <td className='px-6 py-4 text-xs text-foreground-muted'>{new Date(lead.createdAt).toLocaleDateString()}</td>
                    <td className='px-6 py-4'>
                      <div className='flex items-center gap-2'>
                        <button onClick={() => setDetailOpen(lead.id)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='View details'>
                          <HiEye size={16} className='text-foreground-muted hover:text-gold' />
                        </button>
                        <button onClick={() => openEdit(lead)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='Edit'>
                          <HiPencil size={16} className='text-foreground-muted hover:text-gold' />
                        </button>
                        <button onClick={() => handleDelete(lead.id)} className='p-2 hover:bg-white/10 rounded-lg transition-colors' title='Delete'>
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
            lead={leads.find((l) => l.id === detailOpen)!}
            onClose={() => setDetailOpen(null)}
            onStatusChange={(status) => {
              const lead = leads.find((l) => l.id === detailOpen)!;
              handleStatusChange(lead, status);
              setDetailOpen(null);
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
                <h2 className='font-display text-xl font-semibold'>{editingId ? 'Edit Lead' : 'New Lead'}</h2>
                <p className='text-xs text-foreground-muted mt-0.5'>Update lead information and tracking details.</p>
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
                    <label className='admin-label'>Company</label>
                    <input name='clientCompany' value={form.clientCompany} onChange={handleChange} className='admin-input' placeholder='ABC Company' />
                  </div>
                  <div>
                    <label className='admin-label'>Address</label>
                    <input name='clientAddress' value={form.clientAddress} onChange={handleChange} className='admin-input' placeholder='123 Main St' />
                  </div>
                </div>
              </div>

              {/* Lead Details */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Lead Information</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div>
                    <label className='admin-label'>Status *</label>
                    <FormSelect name='status' value={form.status} onChange={handleChange}>
                      {LEAD_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                  <div>
                    <label className='admin-label'>Source *</label>
                    <FormSelect name='source' value={form.source} onChange={handleChange}>
                      {LEAD_SOURCE_OPTIONS.map((src) => (
                        <option key={src} value={src}>
                          {SOURCE_LABELS[src]}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>Notes</label>
                    <textarea name='notes' value={form.notes} onChange={handleChange} rows={2} className='admin-input resize-none' placeholder='Follow-up notes, interests, preferences…' />
                  </div>
                  <div>
                    <label className='admin-label'>Estimated Lifetime Value (TTD)</label>
                    <input type='number' name='estimatedLifetimeValue' value={form.estimatedLifetimeValue || ''} onChange={handleChange} className='admin-input' placeholder='50000' />
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className='px-6 py-4 flex items-center justify-end gap-3 bg-background/50'>
                <button type='button' onClick={() => setFormOpen(false)} className='px-4 py-2 text-sm rounded-lg border border-border/60 hover:bg-white/5 transition-colors'>
                  Cancel
                </button>
                <button type='submit' className='px-4 py-2 text-sm font-semibold bg-gold text-background rounded-lg hover:bg-gold-light transition-colors'>
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailModal({ lead, onClose, onStatusChange }: { lead: Lead; onClose: () => void; onStatusChange: (status: LeadStatus) => void }) {
  return (
    <div className='w-full max-w-2xl bg-surface border border-border/60 my-8 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden'>
      {/* Gold shimmer line */}
      <div className='h-px bg-linear-to-r from-transparent via-gold/40 to-transparent' />

      {/* Modal header */}
      <div className='flex items-center justify-between px-6 py-5 border-b border-border/60 bg-linear-to-br from-surface to-background/50'>
        <div>
          <h2 className='font-display text-xl font-semibold'>{lead.clientName}</h2>
          <p className='text-xs text-foreground-muted mt-0.5'>Lead details and interaction history</p>
        </div>
        <button onClick={onClose} className='w-9 h-9 flex items-center justify-center text-foreground-muted hover:text-foreground bg-white/5 hover:bg-white/10 rounded-xl transition-all'>
          <HiX size={17} />
        </button>
      </div>

      <div className='px-6 py-6 space-y-6 max-h-[70vh] overflow-y-auto'>
        {/* Client Information */}
        <div>
          <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Contact Information</p>
          <div className='bg-white/2 rounded-xl p-4 space-y-2'>
            <div className='flex justify-between'>
              <span className='text-foreground-muted'>Phone:</span>
              <span>{lead.clientPhone}</span>
            </div>
            {lead.clientEmail && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Email:</span>
                <span>{lead.clientEmail}</span>
              </div>
            )}
            {lead.clientCompany && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Company:</span>
                <span>{lead.clientCompany}</span>
              </div>
            )}
            {lead.clientAddress && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Address:</span>
                <span>{lead.clientAddress}</span>
              </div>
            )}
          </div>
        </div>

        {/* Lead Status */}
        <div>
          <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Status</p>
          <div className='bg-white/2 rounded-xl p-4'>
            <div className='relative'>
              <select value={lead.status} onChange={(e) => onStatusChange(e.target.value as LeadStatus)} className='admin-input appearance-none pr-10 cursor-pointer'>
                {LEAD_STATUS_OPTIONS.map((opt) => (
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
        </div>

        {/* Interests */}
        {lead.materialTypes.length > 0 && (
          <div>
            <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Material Interests</p>
            <div className='bg-white/2 rounded-xl p-4 flex flex-wrap gap-2'>
              {lead.materialTypes.map((m) => (
                <span key={m} className='px-3 py-1 bg-gold/20 text-gold text-xs rounded-full'>
                  {m}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Categories */}
        {lead.categories.length > 0 && (
          <div>
            <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Interested Categories</p>
            <div className='bg-white/2 rounded-xl p-4 flex flex-wrap gap-2'>
              {lead.categories.map((c) => (
                <span key={c} className='px-3 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full'>
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Timeline */}
        <div>
          <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Timeline</p>
          <div className='bg-white/2 rounded-xl p-4 space-y-2 text-sm'>
            <div className='flex justify-between'>
              <span className='text-foreground-muted'>Created:</span>
              <span>{new Date(lead.createdAt).toLocaleDateString()}</span>
            </div>
            {lead.lastContactedAt && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Last Contacted:</span>
                <span>{new Date(lead.lastContactedAt).toLocaleDateString()}</span>
              </div>
            )}
            {lead.convertedAt && (
              <div className='flex justify-between'>
                <span className='text-foreground-muted'>Converted:</span>
                <span>{new Date(lead.convertedAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {lead.notes && (
          <div>
            <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold mb-3'>Notes</p>
            <div className='bg-white/2 rounded-xl p-4'>
              <p className='text-sm text-foreground-muted'>{lead.notes}</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className='px-6 py-4 border-t border-border/60 bg-background/50 flex items-center justify-end'>
        <button onClick={onClose} className='px-4 py-2 text-sm font-semibold bg-gold text-background rounded-lg hover:bg-gold-light transition-colors'>
          Close
        </button>
      </div>
    </div>
  );
}
