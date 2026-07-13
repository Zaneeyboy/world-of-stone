'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { getAllPromotions, updatePromotion } from '@/lib/firestore';
import type { Promotion } from '@/types';
import { HiPlus, HiX } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';

export default function AdminPromotionsPage() {
  return (
    <AdminShell title='Promotions'>
      <PromotionsContent />
    </AdminShell>
  );
}

function PromotionsContent() {
  const [promotions, setPromotions] = useState<Promotion[]>(() => getCache<Promotion[]>(CACHE_KEYS.PROMOTIONS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.PROMOTIONS));
  const [formOpen, setFormOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'banner' as const,
    active: true,
  });

  const loadPromotions = async (force = false) => {
    if (!force) {
      const cached = getCache<Promotion[]>(CACHE_KEYS.PROMOTIONS);
      if (cached) {
        setPromotions(cached);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    try {
      const data = await getAllPromotions();
      const sorted = data.sort((a: Promotion, b: Promotion) => b.createdAt - a.createdAt);
      setPromotions(sorted);
      setCache(CACHE_KEYS.PROMOTIONS, sorted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPromotions();
  }, []);

  const columns = useMemo<ColumnDef<Promotion>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Promotion',
        cell: ({ row }) => <span className='font-semibold text-admin-text-primary'>{row.original.title}</span>,
      },
      {
        id: 'message',
        accessorKey: 'message',
        header: 'Message',
        cell: ({ row }) => <span className='text-admin-text-secondary text-sm line-clamp-1'>{row.original.message}</span>,
      },
      {
        id: 'type',
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => <span className='text-xs font-semibold px-2 py-1 rounded-full bg-admin-accent-info/10 text-admin-accent-info capitalize'>{row.original.type}</span>,
      },
      {
        id: 'active',
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${row.original.active ? 'bg-admin-accent-success/10 text-admin-accent-success' : 'bg-admin-accent-danger/10 text-admin-accent-danger'}`}
          >
            {row.original.active ? 'Active' : 'Inactive'}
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
          <div className='flex items-center gap-2'>
            <span className='text-xs text-admin-text-muted'>View in settings</span>
          </div>
        ),
      },
    ],
    [],
  );

  const openNew = () => {
    setForm({
      title: '',
      message: '',
      type: 'banner',
      active: true,
    });
    setEditingId(null);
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
      const data = {
        title: form.title,
        message: form.message,
        type: form.type as Promotion['type'],
        active: form.active,
      };

      if (editingId) {
        await updatePromotion(editingId, data);
        toast.success('Promotion updated successfully');
      }

      invalidateCache(CACHE_KEYS.PROMOTIONS);
      closeModal();
      await loadPromotions(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save promotion');
    }
  };

  const closeModal = () => {
    setIsClosing(true);
    setTimeout(() => {
      setFormOpen(false);
      setIsClosing(false);
    }, 250);
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Promotions</h1>
          <p className='text-admin-text-secondary text-sm'>Manage banners, popups, and promotional messages.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Promotion
        </button>
      </div>

      {loading ? (
        <AdminTableSkeleton columns={6} />
      ) : (
        <AdminDataTable
          columns={columns}
          data={promotions}
          searchColumn='title'
          searchPlaceholder='Search by title or message…'
          pageSize={10}
          emptyState={
            <div className='flex flex-col items-center gap-3'>
              <p className='text-admin-text-muted text-sm'>No promotions found.</p>
              <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                Create your first promotion →
              </button>
            </div>
          }
        />
      )}

      {formOpen && <EditModal form={form} setForm={setForm} onSave={handleSave} onClose={closeModal} isClosing={isClosing} />}
    </div>
  );
}

function EditModal({ form, setForm, onSave, onClose, isClosing }: { form: any; setForm: (form: any) => void; onSave: (e: React.FormEvent) => void; onClose: () => void; isClosing: boolean }) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value });
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4 ${isClosing ? 'animate-modal-backdrop-out' : ''}`}>
      <div
        className={`w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg max-h-[90vh] overflow-y-auto ${isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'}`}
      >
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 sticky top-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>Promotion</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Create a new promotional message</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <form onSubmit={onSave} className='px-6 py-6 space-y-4'>
          <div>
            <label className='admin-label'>Title *</label>
            <input type='text' name='title' value={form.title} onChange={handleChange} required className='admin-input' placeholder='Promotion title' />
          </div>
          <div>
            <label className='admin-label'>Message *</label>
            <textarea name='message' value={form.message} onChange={handleChange} required rows={3} className='admin-input resize-none' placeholder='Promotional message…' />
          </div>
          <div>
            <label className='admin-label'>Display Type *</label>
            <select name='type' value={form.type} onChange={handleChange} className='admin-input'>
              <option value='banner'>Banner</option>
              <option value='badge'>Badge</option>
              <option value='popup'>Popup</option>
            </select>
          </div>
          <div>
            <label className='admin-label'>
              <input type='checkbox' name='active' checked={form.active} onChange={handleChange} className='mr-2' />
              Active
            </label>
          </div>
          <div className='flex items-center justify-end gap-3 pt-4 border-t border-admin-border-subtle'>
            <button type='button' onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
              Cancel
            </button>
            <button type='submit' className='px-6 py-2 text-sm font-semibold bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary-hover transition-colors'>
              Save Promotion
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
