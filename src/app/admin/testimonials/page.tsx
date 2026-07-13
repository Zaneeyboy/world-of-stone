'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import { AdminCard } from '@/components/admin/AdminCard';
import { AdminButton } from '@/components/admin/AdminButton';
import { AdminInput } from '@/components/admin/AdminInput';
import { getTestimonials, updateTestimonial, deleteTestimonial } from '@/lib/firestore';
import type { Testimonial } from '@/types';
import { toast } from 'sonner';
import { HiCheckCircle, HiXCircle, HiTrash, HiEye } from 'react-icons/hi';
import { motion } from 'framer-motion';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';

const TESTIMONIALS_PAGE_SIZE = 10;

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => getCache<Testimonial[]>(CACHE_KEYS.TESTIMONIALS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.TESTIMONIALS));
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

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
      const data = await getTestimonials(undefined, 100);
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

  const handleApprove = async (id: string) => {
    try {
      await updateTestimonial(id, { status: 'approved', approvedAt: Date.now() });
      toast.success('Testimonial approved!');
      invalidateCache(CACHE_KEYS.TESTIMONIALS);
      await fetchTestimonials(true);
    } catch (error) {
      console.error(error);
      toast.error('Failed to approve testimonial');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await updateTestimonial(id, { status: 'rejected' });
      toast.success('Testimonial rejected');
      invalidateCache(CACHE_KEYS.TESTIMONIALS);
      await fetchTestimonials(true);
    } catch (error) {
      console.error(error);
      toast.error('Failed to reject testimonial');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this testimonial?')) return;
    try {
      await deleteTestimonial(id);
      toast.success('Testimonial deleted');
      invalidateCache(CACHE_KEYS.TESTIMONIALS);
      await fetchTestimonials(true);
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete testimonial');
    }
  };

  const filteredTestimonials = testimonials.filter((t) => {
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchesSearch =
      t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.testimonialText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.clientCompany?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    return matchesStatus && matchesSearch;
  });

  const pendingCount = testimonials.filter((t) => t.status === 'pending').length;
  const approvedCount = testimonials.filter((t) => t.status === 'approved').length;

  const totalPages = Math.max(1, Math.ceil(filteredTestimonials.length / TESTIMONIALS_PAGE_SIZE));
  const pageStart = (currentPage - 1) * TESTIMONIALS_PAGE_SIZE;
  const paginatedTestimonials = filteredTestimonials.slice(pageStart, pageStart + TESTIMONIALS_PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, searchQuery]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  return (
    <AdminShell title='Testimonials'>
      <div className='space-y-6'>
        {/* Header */}
        <div>
          <h1 className='text-3xl font-bold text-admin-text-primary mb-1'>Testimonials Management</h1>
          <p className='text-admin-text-secondary'>Review, approve, and manage customer testimonials</p>
        </div>

        {/* Stats */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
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
        </div>

        {/* Filters */}
        <AdminCard>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            {/* Status Filter */}
            <div>
              <label className='text-sm font-semibold text-admin-text-primary mb-2 block'>Filter by Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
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
          <div className='space-y-4'>
            {paginatedTestimonials.map((testimonial, idx) => (
              <motion.div key={testimonial.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
                <AdminCard>
                  <div className='space-y-4'>
                    {/* Header */}
                    <div className='flex items-start justify-between gap-4'>
                      <div className='flex-1 min-w-0'>
                        <div className='flex items-center gap-2 mb-1'>
                          <h3 className='font-semibold text-admin-text-primary'>{testimonial.clientName}</h3>
                          {testimonial.clientCompany && <span className='text-xs bg-admin-surface-2 text-admin-text-secondary px-2 py-1 rounded'>{testimonial.clientCompany}</span>}
                          <span
                            className={`text-xs px-2 py-1 rounded font-medium ${testimonial.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : testimonial.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                          >
                            {testimonial.status.charAt(0).toUpperCase() + testimonial.status.slice(1)}
                          </span>
                        </div>
                        {testimonial.rating && (
                          <div className='flex gap-0.5 mb-2'>
                            {Array.from({ length: testimonial.rating }).map((_, i) => (
                              <span key={i}>⭐</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Text */}
                    <p className='text-admin-text-secondary italic'>{testimonial.testimonialText}</p>

                    {/* Meta */}
                    <div className='text-xs text-admin-text-muted pt-2 border-t border-admin-border'>
                      Submitted {new Date(testimonial.createdAt).toLocaleDateString()} • Source: {testimonial.source}
                      {testimonial.approvedAt && <span> • Approved {new Date(testimonial.approvedAt).toLocaleDateString()}</span>}
                    </div>

                    {/* Actions */}
                    <div className='flex flex-wrap gap-2 pt-2'>
                      {testimonial.status !== 'approved' && (
                        <AdminButton size='sm' variant='success' onClick={() => handleApprove(testimonial.id)} className='flex items-center gap-1'>
                          <HiCheckCircle size={16} />
                          Approve
                        </AdminButton>
                      )}
                      {testimonial.status !== 'rejected' && (
                        <AdminButton size='sm' variant='danger' onClick={() => handleReject(testimonial.id)} className='flex items-center gap-1'>
                          <HiXCircle size={16} />
                          Reject
                        </AdminButton>
                      )}
                      <AdminButton size='sm' variant='secondary' onClick={() => handleDelete(testimonial.id)} className='flex items-center gap-1'>
                        <HiTrash size={16} />
                        Delete
                      </AdminButton>
                    </div>
                  </div>
                </AdminCard>
              </motion.div>
            ))}

            {filteredTestimonials.length > TESTIMONIALS_PAGE_SIZE && (
              <div className='flex items-center justify-between gap-3 border border-admin-border-subtle rounded-lg bg-admin-surface px-4 py-3'>
                <p className='text-sm text-admin-text-secondary'>
                  Page {currentPage} of {totalPages} • {filteredTestimonials.length} total
                </p>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className='px-3 py-1.5 text-xs font-medium rounded border border-admin-border-subtle text-admin-text-secondary hover:bg-admin-surface-2 disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    Previous
                  </button>
                  <button
                    type='button'
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className='px-3 py-1.5 text-xs font-medium rounded border border-admin-border-subtle text-admin-text-secondary hover:bg-admin-surface-2 disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
