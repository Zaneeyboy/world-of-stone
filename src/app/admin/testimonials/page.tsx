'use client';

import { useEffect, useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import * as Dialog from '@radix-ui/react-dialog';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { AdminCard } from '@/components/admin/AdminCard';
import { AdminButton } from '@/components/admin/AdminButton';
import { AdminInput } from '@/components/admin/AdminInput';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import GoogleReviewsPanel from '@/components/admin/GoogleReviewsPanel';
import { getTestimonials } from '@/lib/firestore';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import type { Testimonial } from '@/types';
import { toast } from 'sonner';
import { HiCheckCircle, HiXCircle, HiTrash, HiEye, HiX, HiRefresh } from 'react-icons/hi';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';

const TESTIMONIALS_PAGE_SIZE = 12;

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type ModerationAction = 'approve' | 'reject' | 'delete';

interface ModerateResponse {
  ok: boolean;
  changedCount: number;
  skippedCount: number;
  message?: string;
}

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => getCache<Testimonial[]>(CACHE_KEYS.TESTIMONIALS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.TESTIMONIALS));
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [linkedRefQuery, setLinkedRefQuery] = useState('');
  const [imageFilter, setImageFilter] = useState<'all' | 'with-images' | 'without-images'>('all');
  const [viewing, setViewing] = useState<Testimonial | null>(null);
  const [decisionTarget, setDecisionTarget] = useState<Testimonial | null>(null);
  const [decisionAction, setDecisionAction] = useState<ModerationAction | null>(null);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async (force = false) => {
    if (!force) {
      const cached = getCache<Testimonial[]>(CACHE_KEYS.TESTIMONIALS);
      if (cached) {
        setTestimonials(cached);
        setLoading(false);
        setPermissionDenied(false);
        return;
      }
    }

    setLoading(true);
    try {
      const data = await getTestimonials(undefined, 500);
      setTestimonials(data);
      setCache(CACHE_KEYS.TESTIMONIALS, data);
      setPermissionDenied(false);
    } catch (error) {
      if ((error as { code?: string })?.code === 'permission-denied') {
        setPermissionDenied(true);
      } else {
        console.error(error);
        toast.error('Failed to load testimonials');
      }
    } finally {
      setLoading(false);
    }
  };

  const moderateTestimonials = async (action: ModerationAction, ids: string[]): Promise<ModerateResponse> => {
    const headers = await getFirebaseAuthHeaders(true);
    const response = await fetch('/api/admin/testimonials/moderate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({ action, ids }),
    });

    const payload = (await response.json()) as ModerateResponse & { error?: string };
    if (!response.ok || !payload.ok) {
      throw new Error(payload.error ?? payload.message ?? 'Moderation request failed');
    }

    return payload;
  };

  const refreshTestimonials = async () => {
    setRefreshing(true);
    try {
      invalidateCache(CACHE_KEYS.TESTIMONIALS);
      await fetchTestimonials(true);
      toast.success('Testimonials refreshed.');
    } catch {
      toast.error('Failed to refresh testimonials.');
    } finally {
      setRefreshing(false);
    }
  };

  const performAction = async (action: ModerationAction, testimonial: Testimonial) => {
    setDecisionLoading(true);
    try {
      if (action === 'approve') {
        const result = await moderateTestimonials('approve', [testimonial.id]);
        if (result.changedCount > 0) {
          toast.success('Testimonial approved. It is now eligible for public display.');
        } else {
          toast.error('No testimonial was approved. It may already be approved or unavailable.');
        }
      }

      if (action === 'reject') {
        if (testimonial.status === 'approved') {
          toast.error('Approved testimonials cannot be rejected. Delete it if you need to remove it.');
          return;
        }
        const result = await moderateTestimonials('reject', [testimonial.id]);
        if (result.changedCount > 0) {
          toast.success('Testimonial rejected. It remains stored for record keeping.');
        } else {
          toast.error('No testimonial was rejected. It may already be moderated or unavailable.');
        }
      }

      if (action === 'delete') {
        const result = await moderateTestimonials('delete', [testimonial.id]);
        if (result.changedCount > 0) {
          toast.success('Testimonial deleted.');
        } else {
          toast.error('No testimonial was deleted. It may have already been removed.');
        }
      }

      invalidateCache(CACHE_KEYS.TESTIMONIALS);
      await fetchTestimonials(true);
    } catch (error) {
      console.error(error);
      toast.error('Failed to update testimonial');
    } finally {
      setDecisionLoading(false);
      setDecisionAction(null);
      setDecisionTarget(null);
    }
  };

  const performBulkAction = async (action: 'approve' | 'delete') => {
    const selected = testimonials.filter((t) => selectedIds.includes(t.id));
    if (selected.length === 0) {
      toast.error('Select testimonials first.');
      return;
    }

    setDecisionLoading(true);
    try {
      if (action === 'approve') {
        const result = await moderateTestimonials(
          'approve',
          selected.map((t) => t.id),
        );
        if (result.changedCount > 0) {
          toast.success(`Approved ${result.changedCount} testimonial(s).`);
        } else {
          toast.error('No testimonials were approved.');
        }
      }

      if (action === 'delete') {
        const result = await moderateTestimonials(
          'delete',
          selected.map((t) => t.id),
        );
        if (result.changedCount > 0) {
          toast.success(`Deleted ${result.changedCount} testimonial(s).`);
        } else {
          toast.error('No testimonials were deleted.');
        }
      }

      setSelectedIds([]);
      invalidateCache(CACHE_KEYS.TESTIMONIALS);
      await fetchTestimonials(true);
    } catch (error) {
      console.error(error);
      toast.error('Bulk action failed.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const openAction = (action: ModerationAction, testimonial: Testimonial) => {
    if (action === 'delete') {
      setDecisionAction(action);
      setDecisionTarget(testimonial);
      return;
    }
    void performAction(action, testimonial);
  };

  const filteredTestimonials = testimonials.filter((t) => {
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    const linkedValue = `${t.linkedProjectId ?? ''} ${t.linkedJobId ?? ''} ${t.projectTitle ?? ''}`.toLowerCase();
    const matchesLinkedRef = !linkedRefQuery.trim() || linkedValue.includes(linkedRefQuery.toLowerCase());
    const hasImages = (t.proofImages?.length ?? 0) > 0;
    const matchesImageFilter = imageFilter === 'all' || (imageFilter === 'with-images' ? hasImages : !hasImages);
    const matchesSearch =
      t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.testimonialText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.clientCompany?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (t.clientEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    return matchesStatus && matchesSearch && matchesLinkedRef && matchesImageFilter;
  });

  const pendingCount = testimonials.filter((t) => t.status === 'pending').length;
  const approvedCount = testimonials.filter((t) => t.status === 'approved').length;
  const rejectedCount = testimonials.filter((t) => t.status === 'rejected').length;

  useEffect(() => {
    // Keep selection valid when data refreshes or filters change.
    const visibleIds = new Set(filteredTestimonials.map((t) => t.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => visibleIds.has(id));
      if (next.length === prev.length && next.every((id, index) => id === prev[index])) {
        return prev;
      }
      return next;
    });
  }, [filteredTestimonials]);

  const columns = useMemo<ColumnDef<Testimonial>[]>(
    () => [
      {
        id: 'select',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <input
            type='checkbox'
            checked={selectedIds.includes(row.original.id)}
            onChange={(e) => {
              const checked = e.target.checked;
              setSelectedIds((prev) => (checked ? [...prev, row.original.id] : prev.filter((id) => id !== row.original.id)));
            }}
            onClick={(e) => e.stopPropagation()}
            className='h-4 w-4 rounded border-admin-border-subtle'
            aria-label={`Select testimonial ${row.original.clientName}`}
          />
        ),
      },
      {
        id: 'client',
        accessorFn: (row) => row.clientName,
        header: 'Client',
        cell: ({ row }) => (
          <div>
            <p className='font-semibold text-admin-text-primary'>{row.original.clientName}</p>
            <p className='text-xs text-admin-text-muted'>{row.original.clientEmail}</p>
          </div>
        ),
      },
      {
        id: 'company',
        accessorFn: (row) => row.clientCompany ?? '',
        header: 'Company',
        cell: ({ row }) => <span className='text-sm text-admin-text-secondary'>{row.original.clientCompany || '—'}</span>,
      },
      {
        id: 'rating',
        accessorFn: (row) => row.rating ?? 0,
        header: 'Rating',
        cell: ({ row }) => <span className='text-sm text-admin-text-primary'>{'★'.repeat(row.original.rating ?? 0) || '—'}</span>,
      },
      {
        id: 'status',
        accessorFn: (row) => row.status,
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${
              row.original.status === 'approved'
                ? 'bg-admin-accent-success/10 text-admin-accent-success'
                : row.original.status === 'pending'
                  ? 'bg-admin-accent-warning-light text-admin-accent-warning'
                  : 'bg-admin-accent-danger-light text-admin-accent-danger'
            }`}
          >
            {row.original.status}
          </span>
        ),
      },
      {
        id: 'preview',
        accessorFn: (row) => row.testimonialText,
        header: 'Preview',
        cell: ({ row }) => <p className='max-w-md text-sm text-admin-text-secondary line-clamp-2'>{row.original.testimonialText}</p>,
      },
      {
        id: 'linked',
        accessorFn: (row) => row.linkedProjectId ?? row.linkedJobId ?? '',
        header: 'Linked Ref',
        cell: ({ row }) => (
          <span className='text-xs text-admin-text-muted'>
            {row.original.linkedProjectId ? `Project: ${row.original.linkedProjectId}` : row.original.linkedJobId ? `Job: ${row.original.linkedJobId}` : '—'}
          </span>
        ),
      },
      {
        id: 'proof',
        accessorFn: (row) => row.proofImages?.length ?? 0,
        header: 'Images',
        cell: ({ row }) => <span className='text-xs text-admin-text-muted'>{row.original.proofImages?.length ?? 0}</span>,
      },
      {
        id: 'createdAt',
        accessorFn: (row) => row.createdAt,
        header: 'Submitted',
        cell: ({ row }) => <span className='text-xs text-admin-text-muted'>{new Date(row.original.createdAt).toLocaleDateString()}</span>,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            <AdminButton
              size='sm'
              variant='secondary'
              onClick={(e) => {
                e.stopPropagation();
                setViewing(row.original);
              }}
              className='flex items-center gap-1'
            >
              <HiEye size={15} />
              View
            </AdminButton>
            {row.original.status !== 'approved' && (
              <AdminButton
                size='sm'
                variant='success'
                onClick={(e) => {
                  e.stopPropagation();
                  openAction('approve', row.original);
                }}
              >
                <HiCheckCircle size={15} />
              </AdminButton>
            )}
            {row.original.status === 'pending' && (
              <AdminButton
                size='sm'
                variant='danger'
                onClick={(e) => {
                  e.stopPropagation();
                  openAction('reject', row.original);
                }}
              >
                <HiXCircle size={15} />
              </AdminButton>
            )}
            <AdminButton
              size='sm'
              variant='secondary'
              onClick={(e) => {
                e.stopPropagation();
                openAction('delete', row.original);
              }}
            >
              <HiTrash size={15} />
            </AdminButton>
          </div>
        ),
      },
    ],
    [selectedIds],
  );

  const actionTitle = decisionAction === 'approve' ? 'Approve testimonial?' : decisionAction === 'reject' ? 'Reject testimonial?' : decisionAction === 'delete' ? 'Delete testimonial?' : '';
  const actionDescription =
    decisionAction === 'approve'
      ? 'This testimonial will be marked approved and can appear on public pages.'
      : decisionAction === 'reject'
        ? 'This testimonial will remain stored, but it will not appear on public pages.'
        : decisionAction === 'delete'
          ? 'This will permanently remove the testimonial from records.'
          : '';
  const actionLabel = decisionAction === 'approve' ? 'Approve' : decisionAction === 'reject' ? 'Reject' : decisionAction === 'delete' ? 'Delete' : 'Confirm';

  return (
    <AdminShell title='Testimonials'>
      <div className='space-y-6'>
        {/* Header */}
        <div>
          <h1 className='text-3xl font-bold text-admin-text-primary mb-1'>Testimonials Management</h1>
          <p className='text-admin-text-secondary'>Review, approve, and manage customer testimonials</p>
        </div>

        <GoogleReviewsPanel
          testimonials={testimonials}
          onChanged={() => {
            invalidateCache(CACHE_KEYS.TESTIMONIALS);
            void fetchTestimonials(true);
          }}
        />

        <div className='flex justify-end'>
          <AdminButton size='sm' variant='secondary' onClick={() => void refreshTestimonials()} disabled={loading || refreshing || decisionLoading}>
            <span className='inline-flex items-center gap-2'>
              <HiRefresh size={15} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </span>
          </AdminButton>
        </div>

        {/* Stats */}
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
          <AdminCard>
            <div className='space-y-1'>
              <p className='text-admin-text-secondary text-sm'>Total Testimonials</p>
              <p className='text-2xl font-bold text-admin-text-primary'>{testimonials.length}</p>
            </div>
          </AdminCard>
          <AdminCard>
            <div className='space-y-1'>
              <p className='text-admin-text-secondary text-sm'>Pending Review</p>
              <p className='text-2xl font-bold text-admin-accent-primary'>{pendingCount}</p>
            </div>
          </AdminCard>
          <AdminCard>
            <div className='space-y-1'>
              <p className='text-admin-text-secondary text-sm'>Approved</p>
              <p className='text-2xl font-bold text-admin-accent-success'>{approvedCount}</p>
            </div>
          </AdminCard>
          <AdminCard>
            <div className='space-y-1'>
              <p className='text-admin-text-secondary text-sm'>Rejected</p>
              <p className='text-2xl font-bold text-admin-accent-danger'>{rejectedCount}</p>
            </div>
          </AdminCard>
        </div>

        {/* Filters */}
        <AdminCard>
          <div className='space-y-4'>
            <div className='flex flex-wrap gap-2'>
              {[
                { key: 'all' as StatusFilter, label: 'All', count: testimonials.length },
                { key: 'pending' as StatusFilter, label: 'Pending', count: pendingCount },
                { key: 'approved' as StatusFilter, label: 'Approved', count: approvedCount },
                { key: 'rejected' as StatusFilter, label: 'Rejected', count: rejectedCount },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type='button'
                  onClick={() => setFilterStatus(chip.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filterStatus === chip.key ? 'bg-admin-accent-primary text-white' : 'bg-admin-surface-2 text-admin-text-secondary hover:bg-admin-surface-3'
                  }`}
                >
                  {chip.label} ({chip.count})
                </button>
              ))}
            </div>

            <div className='flex flex-wrap gap-2'>
              <AdminButton
                size='sm'
                variant='secondary'
                onClick={() => {
                  const ids = filteredTestimonials.map((t) => t.id);
                  setSelectedIds(ids);
                }}
              >
                Select Filtered
              </AdminButton>
              <AdminButton size='sm' variant='secondary' onClick={() => setSelectedIds([])}>
                Clear Selection
              </AdminButton>
              <AdminButton size='sm' variant='success' disabled={selectedIds.length === 0 || decisionLoading} onClick={() => void performBulkAction('approve')}>
                Bulk Approve
              </AdminButton>
              <AdminButton
                size='sm'
                variant='danger'
                disabled={selectedIds.length === 0 || decisionLoading}
                onClick={() => {
                  setDecisionAction('delete');
                  setDecisionTarget({ id: '__bulk__' } as Testimonial);
                }}
              >
                Bulk Delete
              </AdminButton>
            </div>

            <div className='text-xs text-admin-text-muted'>Selected: {selectedIds.length}</div>

            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              {/* Status Filter */}
              <div>
                <label className='text-sm font-semibold text-admin-text-primary mb-2 block'>Filter by Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as StatusFilter)}
                  className='w-full px-3 py-2 border border-admin-border rounded-lg bg-admin-surface text-admin-text-primary text-sm'
                >
                  <option value='all'>All Testimonials</option>
                  <option value='pending'>Pending Review</option>
                  <option value='approved'>Approved</option>
                  <option value='rejected'>Rejected</option>
                </select>
              </div>

              {/* Search */}
              <div>
                <label className='text-sm font-semibold text-admin-text-primary mb-2 block'>Search</label>
                <AdminInput type='text' placeholder='Search by name, company, or content...' value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>

              <div>
                <label className='text-sm font-semibold text-admin-text-primary mb-2 block'>Linked Ref / Images</label>
                <div className='space-y-2'>
                  <AdminInput type='text' placeholder='Project ID, Job ID, or project title...' value={linkedRefQuery} onChange={(e) => setLinkedRefQuery(e.target.value)} />
                  <select
                    value={imageFilter}
                    onChange={(e) => setImageFilter(e.target.value as 'all' | 'with-images' | 'without-images')}
                    className='w-full px-3 py-2 border border-admin-border rounded-lg bg-admin-surface text-admin-text-primary text-sm'
                  >
                    <option value='all'>All testimonials</option>
                    <option value='with-images'>With images only</option>
                    <option value='without-images'>Without images only</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </AdminCard>

        {/* Testimonials List */}
        {loading ? (
          <div className='text-center py-12'>
            <div className='inline-block w-8 h-8 border-2 border-admin-border border-t-admin-accent-primary rounded-full animate-spin' />
          </div>
        ) : permissionDenied ? (
          <AdminCard className='text-center py-12'>
            <HiEye size={48} className='mx-auto mb-4 text-admin-text-muted' />
            <p className='text-admin-text-secondary'>You do not have permission to view testimonials.</p>
          </AdminCard>
        ) : filteredTestimonials.length === 0 ? (
          <AdminCard className='text-center py-12'>
            <HiEye size={48} className='mx-auto mb-4 text-admin-text-muted' />
            <p className='text-admin-text-secondary'>No testimonials found</p>
          </AdminCard>
        ) : (
          <AdminDataTable
            columns={columns}
            data={filteredTestimonials}
            searchColumn='client'
            searchPlaceholder='Search testimonial text, client, company or email…'
            pageSize={TESTIMONIALS_PAGE_SIZE}
          />
        )}

        <Dialog.Root open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
          <Dialog.Portal>
            <Dialog.Overlay className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm' />
            <Dialog.Content className='fixed left-1/2 top-1/2 z-50 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-admin-border-subtle bg-admin-surface shadow-2xl'>
              {viewing && (
                <div className='p-6 space-y-5'>
                  <div className='flex items-start justify-between gap-4'>
                    <div>
                      <Dialog.Title className='text-xl font-semibold text-admin-text-primary'>Testimonial Review</Dialog.Title>
                      <p className='text-sm text-admin-text-secondary mt-1'>Full testimonial details and moderation actions.</p>
                    </div>
                    <Dialog.Close asChild>
                      <button className='p-2 rounded-lg hover:bg-admin-surface-2 text-admin-text-muted hover:text-admin-text-primary'>
                        <HiX size={18} />
                      </button>
                    </Dialog.Close>
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-3 text-sm'>
                    <div className='rounded-lg border border-admin-border-subtle bg-admin-surface-2 px-3 py-2'>
                      <p className='text-admin-text-muted text-xs uppercase tracking-wider'>Client</p>
                      <p className='font-semibold text-admin-text-primary'>{viewing.clientName}</p>
                      <p className='text-admin-text-secondary text-xs'>{viewing.clientEmail}</p>
                    </div>
                    <div className='rounded-lg border border-admin-border-subtle bg-admin-surface-2 px-3 py-2'>
                      <p className='text-admin-text-muted text-xs uppercase tracking-wider'>Status</p>
                      <p className='font-semibold text-admin-text-primary capitalize'>{viewing.status}</p>
                      <p className='text-admin-text-secondary text-xs'>Submitted {new Date(viewing.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className='rounded-xl border border-admin-border-subtle bg-admin-surface-2 p-4'>
                    <p className='text-xs text-admin-text-muted uppercase tracking-wider mb-2'>Full Testimonial</p>
                    <p className='text-sm leading-relaxed text-admin-text-primary whitespace-pre-wrap'>{viewing.testimonialText}</p>
                  </div>

                  <div className='flex flex-wrap gap-2 justify-end'>
                    {viewing.status !== 'approved' && (
                      <AdminButton size='sm' variant='success' onClick={() => openAction('approve', viewing)} className='flex items-center gap-1'>
                        <HiCheckCircle size={15} />
                        Approve
                      </AdminButton>
                    )}
                    {viewing.status === 'pending' && (
                      <AdminButton size='sm' variant='danger' onClick={() => openAction('reject', viewing)} className='flex items-center gap-1'>
                        <HiXCircle size={15} />
                        Reject
                      </AdminButton>
                    )}
                    <AdminButton size='sm' variant='secondary' onClick={() => openAction('delete', viewing)} className='flex items-center gap-1'>
                      <HiTrash size={15} />
                      Delete
                    </AdminButton>
                  </div>
                </div>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        <ConfirmDialog
          open={!!decisionTarget && decisionAction === 'delete'}
          onOpenChange={(open) => {
            if (!open && !decisionLoading) {
              setDecisionAction(null);
              setDecisionTarget(null);
            }
          }}
          title={decisionTarget?.id === '__bulk__' ? 'Delete selected testimonials?' : actionTitle}
          description={decisionTarget?.id === '__bulk__' ? `This will permanently remove ${selectedIds.length} selected testimonial(s).` : actionDescription}
          confirmLabel={decisionLoading ? 'Working…' : decisionTarget?.id === '__bulk__' ? 'Delete selected' : actionLabel}
          onConfirm={() => {
            if (decisionTarget?.id === '__bulk__') {
              void performBulkAction('delete');
              setDecisionAction(null);
              setDecisionTarget(null);
              return;
            }
            if (decisionTarget && decisionAction) {
              void performAction(decisionAction, decisionTarget);
            }
          }}
          variant='danger'
        />
      </div>
    </AdminShell>
  );
}
