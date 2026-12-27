'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { createLead, getLeads, updateLead, deleteLead, getLeadConversionStats } from '@/lib/firestore';
import type { Lead, LeadStatus, LeadSource } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiChevronDown, HiEye, HiPhone, HiDocumentText } from 'react-icons/hi';
import Link from 'next/link';
import { followUpIsDue, followUpIsOverdue } from '@/lib/followUps';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';
import { FaWhatsapp } from 'react-icons/fa';
import { phoneDigits, whatsappLink } from '@/lib/contact';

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

function cleanLeadPayload(data: FormData): FormData {
  const raw = data.nextActionDate as unknown;
  // The date box gives "YYYY-MM-DD"; store it as a time like the rest of the app. Empty clears it.
  const nextActionDate = typeof raw === 'string' ? (raw ? new Date(`${raw}T09:00:00-04:00`).getTime() : null) : raw;
  return Object.fromEntries(Object.entries({ ...data, nextActionDate }).filter(([, value]) => value !== undefined)) as FormData;
}

/** "YYYY-MM-DD" in Trinidad time, for a date box. */
function toDateInput(ms: unknown): string {
  if (typeof ms === 'string') return ms;
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
  return new Date(ms - 4 * 3_600_000).toISOString().slice(0, 10);
}


type FollowUpFilter = '' | 'due' | 'measure';

export default function AdminLeadsPage() {
  return (
    <AdminShell title='Leads'>
      <LeadsContent />
    </AdminShell>
  );
}

function LeadsContent() {
  const [leads, setLeads] = useState<Lead[]>(() => getCache<Lead[]>(CACHE_KEYS.LEADS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.LEADS));
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<LeadStatus | ''>('');
  const [filterSource, setFilterSource] = useState<LeadSource | ''>('');
  const [filterFollowUp, setFilterFollowUp] = useState<FollowUpFilter>('');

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

  const [stats, setStats] = useState(
    () =>
      getCache<{
        totalLeads: number;
        newLeads: number;
        quoted: number;
        won: number;
        conversionRate: number;
        leadsBySource: Record<LeadSource, number>;
      }>(CACHE_KEYS.LEADS_STATS) ?? {
        totalLeads: 0,
        newLeads: 0,
        quoted: 0,
        won: 0,
        conversionRate: 0,
        leadsBySource: {} as Record<LeadSource, number>,
      },
  );

  const loadLeads = async (force = false) => {
    let usedCache = false;
    if (!force) {
      const cachedLeads = getCache<Lead[]>(CACHE_KEYS.LEADS);
      const cachedStats = getCache<typeof stats>(CACHE_KEYS.LEADS_STATS);
      if (cachedLeads) {
        setLeads(cachedLeads);
        usedCache = true;
      }
      if (cachedStats) {
        setStats(cachedStats);
      }
      if (cachedLeads || cachedStats) {
        setLoading(false);
      }
    }

    if (!usedCache || force) {
      setLoading(true);
    }

    try {
      const data = await getLeads();
      const sorted = data.sort((a, b) => b.createdAt - a.createdAt);
      const conversionStats = await getLeadConversionStats();
      setLeads(sorted);
      setStats(conversionStats);
      setCache(CACHE_KEYS.LEADS, sorted);
      setCache(CACHE_KEYS.LEADS_STATS, conversionStats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
    // The dashboard's follow-ups card links here with ?followup=due.
    const followup = new URLSearchParams(window.location.search).get('followup');
    if (followup === 'due' || followup === 'measure') setFilterFollowUp(followup);
  }, []);

  // Filter leads based on status and source
  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (filterStatus && l.status !== filterStatus) return false;
      if (filterSource && l.source !== filterSource) return false;
      if (filterFollowUp === 'due' && !followUpIsDue(l)) return false;
      if (filterFollowUp === 'measure' && !l.tags?.includes('free-measure')) return false;
      return true;
    });
  }, [leads, filterStatus, filterSource, filterFollowUp]);

  // Define table columns
  const columns = useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        id: 'clientName',
        accessorKey: 'clientName',
        header: 'Client',
        cell: ({ row }) => (
          <div>
            <p className='font-semibold text-admin-text-primary'>{row.original.clientName}</p>
            {row.original.clientCompany && <p className='text-xs text-admin-text-muted'>{row.original.clientCompany}</p>}
          </div>
        ),
      },
      {
        id: 'contact',
        header: 'Contact',
        cell: ({ row }) => (
          <div>
            <p className='text-sm text-admin-text-secondary'>{row.original.clientPhone}</p>
            {row.original.clientEmail && <p className='text-xs text-admin-text-muted truncate max-w-50'>{row.original.clientEmail}</p>}
            {phoneDigits(row.original.clientPhone) && (
              <div className='mt-1 flex gap-1.5' onClick={(e) => e.stopPropagation()}>
                <a href={`tel:+${phoneDigits(row.original.clientPhone)}`} className='inline-flex items-center gap-1 rounded-md border border-admin-border px-2 py-0.5 text-xs text-admin-text-secondary hover:text-admin-text-primary' title='Call'>
                  <HiPhone size={12} /> Call
                </a>
                <a
                  href={whatsappLink(`Hi ${row.original.clientName.split(' ')[0]}, this is World of Stone following up on your enquiry.`, phoneDigits(row.original.clientPhone))}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-1 rounded-md border border-admin-border px-2 py-0.5 text-xs text-[#128C7E] hover:bg-green-50'
                  title='WhatsApp'
                >
                  <FaWhatsapp size={12} /> WhatsApp
                </a>
              </div>
            )}
          </div>
        ),
      },
      {
        id: 'nextActionDate',
        accessorFn: (l) => l.nextActionDate ?? Number.MAX_SAFE_INTEGER,
        header: 'Follow up',
        cell: ({ row }) => {
          const l = row.original;
          const due = l.nextActionDate;
          const late = followUpIsOverdue(l);
          const today = !late && followUpIsDue(l);
          return (
            <div className='space-y-1'>
              {due ? (
                <span className={`text-xs font-medium ${late ? 'text-red-600' : today ? 'text-amber-600' : 'text-admin-text-muted'}`}>
                  {late ? 'Overdue · ' : today ? 'Today · ' : ''}
                  {new Date(due).toLocaleDateString('en-TT', { day: 'numeric', month: 'short' })}
                </span>
              ) : (
                <span className='text-xs text-admin-text-muted'>—</span>
              )}
              {l.tags?.includes('free-measure') && <span className='block w-max rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800'>Free measure</span>}
            </div>
          );
        },
      },
      {
        id: 'source',
        accessorKey: 'source',
        header: 'Source',
        cell: ({ row }) => <span className='text-xs text-admin-text-muted'>{SOURCE_LABELS[row.original.source]}</span>,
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
              onChange={(e) => handleStatusChange(row.original, e.target.value as LeadStatus)}
              onClick={(e) => e.stopPropagation()}
            >
              {LEAD_STATUS_OPTIONS.map((opt) => (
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
            <Link
              href={`/admin/jobs?fromLead=${encodeURIComponent(row.original.id)}`}
              onClick={(e) => e.stopPropagation()}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title={row.original.linkedJobIds?.length ? 'Make another quote from this lead' : 'Make a quote from this lead'}
              aria-label='Make a quote from this lead'
            >
              <HiDocumentText size={16} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </Link>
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
      const payload = cleanLeadPayload(form);

      if (editingId) {
        await updateLead(editingId, payload);
        toast.success('Lead updated successfully');
      } else {
        const createdId = await createLead(payload);
        toast.success(`Lead created successfully (${createdId.slice(0, 6)})`);
      }
      invalidateCache(CACHE_KEYS.LEADS, CACHE_KEYS.LEADS_STATS);
      setFormOpen(false);
      await loadLeads(true);
    } catch (err: unknown) {
      console.error('Lead save failed:', err);
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Failed to save lead: ${message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this lead? This cannot be undone.')) return;
    try {
      await deleteLead(id);
      toast.success('Lead deleted successfully');
      invalidateCache(CACHE_KEYS.LEADS, CACHE_KEYS.LEADS_STATS);
      await loadLeads(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete lead');
    }
  };

  const handleStatusChange = async (lead: Lead, status: LeadStatus) => {
    try {
      await updateLead(lead.id, { status });
      toast.success('Lead status updated');
      invalidateCache(CACHE_KEYS.LEADS, CACHE_KEYS.LEADS_STATS);
      await loadLeads(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update lead status');
    }
  };

  return (
    <div className='space-y-6'>
      {/* Page Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Leads</h1>
          <p className='text-admin-text-secondary text-sm'>Track and manage all customer leads and inquiries.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Lead
        </button>
      </div>

      {/* Statistics */}
      <div className='grid grid-cols-2 sm:grid-cols-5 gap-4'>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Total Leads</p>
          <p className='text-3xl font-semibold text-admin-accent-primary mt-2'>{stats.totalLeads}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>New</p>
          <p className='text-3xl font-semibold text-admin-accent-info mt-2'>{stats.newLeads}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Quoted</p>
          <p className='text-3xl font-semibold text-admin-accent-warning mt-2'>{stats.quoted}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Won</p>
          <p className='text-3xl font-semibold text-admin-accent-success mt-2'>{stats.won}</p>
        </div>
        <div className='admin-card'>
          <p className='text-admin-text-muted text-xs uppercase tracking-wider font-semibold'>Conversion Rate</p>
          <p className='text-3xl font-semibold text-admin-accent-primary mt-2'>{stats.conversionRate.toFixed(1)}%</p>
        </div>
      </div>

      {/* Filters */}
      <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-4'>
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
          <div className='relative'>
            <select className='admin-input w-full appearance-none pr-8 cursor-pointer' value={filterStatus} onChange={(e) => setFilterStatus((e.target.value as LeadStatus) || '')}>
              <option value=''>All Statuses</option>
              {LEAD_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-text-secondary'>
              <HiChevronDown size={13} />
            </div>
          </div>
          <div className='relative'>
            <select className='admin-input w-full appearance-none pr-8 cursor-pointer' value={filterSource} onChange={(e) => setFilterSource((e.target.value as LeadSource) || '')}>
              <option value=''>All Sources</option>
              {LEAD_SOURCE_OPTIONS.map((src) => (
                <option key={src} value={src}>
                  {SOURCE_LABELS[src]}
                </option>
              ))}
            </select>
            <div className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-text-secondary'>
              <HiChevronDown size={13} />
            </div>
          </div>
          <div className='relative'>
            <select className='admin-input w-full appearance-none pr-8 cursor-pointer' value={filterFollowUp} onChange={(e) => setFilterFollowUp(e.target.value as FollowUpFilter)} aria-label='Follow-ups'>
              <option value=''>All follow-ups</option>
              <option value='due'>Due today or overdue</option>
              <option value='measure'>Free measure requests</option>
            </select>
            <div className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-text-secondary'>
              <HiChevronDown size={13} />
            </div>
          </div>
        </div>
      </div>

      {/* Table with TanStack */}
      {loading ? (
        <AdminTableSkeleton columns={6} />
      ) : (
        <AdminDataTable
          columns={columns}
          data={filteredLeads}
          searchColumn='clientName'
          searchPlaceholder='Search by client name, phone, email or status…'
          pageSize={10}
          emptyState={
            <div className='flex flex-col items-center gap-3'>
              <p className='text-admin-text-muted text-sm'>No leads found.</p>
              <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                Create your first lead →
              </button>
            </div>
          }
        />
      )}

      {/* Detail Modal */}
      {detailOpen && (
        <DetailModal
          lead={leads.find((l) => l.id === detailOpen)!}
          onClose={() => setDetailOpen(null)}
          onStatusChange={(status) => {
            const lead = leads.find((l) => l.id === detailOpen)!;
            handleStatusChange(lead, status);
            setDetailOpen(null);
          }}
        />
      )}

      {/* Edit/Create Modal */}
      {formOpen && <EditModal lead={editingId ? leads.find((l) => l.id === editingId) : null} form={form} setForm={setForm} onSave={handleSave} onClose={() => setFormOpen(false)} />}
    </div>
  );
}

function DetailModal({ lead, onClose, onStatusChange }: { lead: Lead; onClose: () => void; onStatusChange: (status: LeadStatus) => void }) {
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4'>
      <div className='animate-modal-panel w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg'>
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>{lead.clientName}</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Lead details and information</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <div className='px-6 py-6 space-y-4 max-h-[60vh] overflow-y-auto'>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Phone</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>{lead.clientPhone}</p>
            </div>
            {lead.clientEmail && (
              <div>
                <p className='text-xs font-semibold text-admin-text-muted uppercase'>Email</p>
                <p className='text-sm font-medium text-admin-text-primary mt-1 truncate'>{lead.clientEmail}</p>
              </div>
            )}
            {lead.clientCompany && (
              <div>
                <p className='text-xs font-semibold text-admin-text-muted uppercase'>Company</p>
                <p className='text-sm font-medium text-admin-text-primary mt-1'>{lead.clientCompany}</p>
              </div>
            )}
            {lead.clientAddress && (
              <div className='col-span-2'>
                <p className='text-xs font-semibold text-admin-text-muted uppercase'>Address</p>
                <p className='text-sm font-medium text-admin-text-primary mt-1'>{lead.clientAddress}</p>
              </div>
            )}
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase'>Source</p>
              <p className='text-sm font-medium text-admin-text-primary mt-1'>{SOURCE_LABELS[lead.source]}</p>
            </div>
          </div>
          <div>
            <p className='text-xs font-semibold text-admin-text-muted uppercase mb-2'>Status</p>
            <select value={lead.status} onChange={(e) => onStatusChange(e.target.value as LeadStatus)} className='admin-input w-full'>
              {LEAD_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {lead.notes && (
            <div>
              <p className='text-xs font-semibold text-admin-text-muted uppercase mb-2'>Notes</p>
              <p className='text-sm text-admin-text-primary bg-admin-surface-2 p-3 rounded-lg'>{lead.notes}</p>
            </div>
          )}
        </div>
        <div className='flex items-center justify-end gap-3 px-6 py-4 border-t border-admin-border-subtle bg-admin-surface-2'>
          <button onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
            Close
          </button>
          <Link
            href={`/admin/jobs?fromLead=${encodeURIComponent(lead.id)}`}
            className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
          >
            <HiDocumentText size={14} />
            Make quote
          </Link>
        </div>
      </div>
    </div>
  );
}

function EditModal({ lead, form, setForm, onSave, onClose }: { lead?: Lead | null; form: FormData; setForm: (form: FormData) => void; onSave: (e: React.FormEvent) => void; onClose: () => void }) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4'>
      <div className='animate-modal-panel w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg max-h-[90vh] overflow-y-auto'>
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 sticky top-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>{lead ? 'Edit Lead' : 'New Lead'}</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Update lead information and tracking details</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <form onSubmit={onSave} className='px-6 py-6 space-y-5'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='admin-label'>Client Name *</label>
              <input type='text' name='clientName' value={form.clientName} onChange={handleChange} required className='admin-input' placeholder='John Doe' />
            </div>
            <div>
              <label className='admin-label'>Phone *</label>
              <input type='tel' name='clientPhone' value={form.clientPhone} onChange={handleChange} required className='admin-input' placeholder='+1 (555) 123-4567' />
            </div>
            <div>
              <label className='admin-label'>Email</label>
              <input type='email' name='clientEmail' value={form.clientEmail} onChange={handleChange} className='admin-input' placeholder='john@example.com' />
            </div>
            <div>
              <label className='admin-label'>Company</label>
              <input type='text' name='clientCompany' value={form.clientCompany} onChange={handleChange} className='admin-input' placeholder='ABC Corp' />
            </div>
            <div className='sm:col-span-2'>
              <label className='admin-label'>Address</label>
              <input type='text' name='clientAddress' value={form.clientAddress || ''} onChange={handleChange} className='admin-input' placeholder='Street, area, city' />
            </div>
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='admin-label' htmlFor='lead-next-action'>
                Follow up on
              </label>
              <input id='lead-next-action' type='date' name='nextActionDate' value={toDateInput(form.nextActionDate)} onChange={handleChange} className='admin-input' />
              <p className='text-xs text-admin-text-muted mt-1'>Shows as due on the Leads list on that day.</p>
            </div>
          </div>
          <div>
            <label className='admin-label'>Notes</label>
            <textarea name='notes' value={form.notes} onChange={handleChange} rows={3} className='admin-input resize-none' placeholder='Follow-up notes, interests, preferences…' />
          </div>
          <div className='flex items-center justify-end gap-3 pt-4 border-t border-admin-border-subtle'>
            <button type='button' onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
              Cancel
            </button>
            <button type='submit' className='px-6 py-2 text-sm font-semibold bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary-hover transition-colors'>
              Save Lead
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
