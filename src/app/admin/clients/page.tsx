'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { getClients, updateClient, deleteClient } from '@/lib/firestore';
import type { Client } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';

export default function AdminClientsPage() {
  return (
    <AdminShell title='Clients'>
      <ClientsContent />
    </AdminShell>
  );
}

function ClientsContent() {
  const [clients, setClients] = useState<Client[]>(() => getCache<Client[]>(CACHE_KEYS.CLIENTS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.CLIENTS));
  const [formOpen, setFormOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    notes: '',
  });

  const loadClients = async (force = false) => {
    if (!force) {
      const cached = getCache<Client[]>(CACHE_KEYS.CLIENTS);
      if (cached) {
        setClients(cached);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    try {
      const data = await getClients();
      const sorted = data.sort((a, b) => b.createdAt - a.createdAt);
      setClients(sorted);
      setCache(CACHE_KEYS.CLIENTS, sorted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const columns = useMemo<ColumnDef<Client>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        header: 'Client Name',
        cell: ({ row }) => <span className='font-semibold text-admin-text-primary'>{row.original.name}</span>,
      },
      {
        id: 'email',
        accessorKey: 'email',
        header: 'Email',
        cell: ({ row }) => <span className='text-admin-text-secondary text-sm truncate max-w-50'>{row.original.email || '—'}</span>,
      },
      {
        id: 'phone',
        accessorKey: 'phone',
        header: 'Phone',
        cell: ({ row }) => <span className='text-admin-text-secondary'>{row.original.phone}</span>,
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'Added',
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
      name: '',
      email: '',
      phone: '',
      address: '',
      notes: '',
    });
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (client: Client) => {
    setForm({
      name: client.name,
      email: client.email || '',
      phone: client.phone,
      address: client.address || '',
      notes: client.notes || '',
    });
    setEditingId(client.id);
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
        name: form.name,
        email: form.email || undefined,
        phone: form.phone,
        address: form.address || undefined,
        notes: form.notes || undefined,
      };

      if (editingId) {
        await updateClient(editingId, data);
        toast.success('Client updated successfully');
      }

      invalidateCache(CACHE_KEYS.CLIENTS);
      closeModal();
      await loadClients(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save client');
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
    if (!confirm('Delete this client?')) return;
    try {
      await deleteClient(id);
      toast.success('Client deleted successfully');
      invalidateCache(CACHE_KEYS.CLIENTS);
      await loadClients(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete client');
    }
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Clients</h1>
          <p className='text-admin-text-secondary text-sm'>Manage all customer information and contacts.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Client
        </button>
      </div>

      {loading ? (
        <AdminTableSkeleton columns={5} />
      ) : (
        <AdminDataTable
          columns={columns}
          data={clients}
          searchColumn='name'
          searchPlaceholder='Search by name, email or phone…'
          pageSize={15}
          emptyState={
            <div className='flex flex-col items-center gap-3'>
              <p className='text-admin-text-muted text-sm'>No clients found.</p>
              <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                Add your first client →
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4 ${isClosing ? 'animate-modal-backdrop-out' : ''}`}
      onMouseDown={(event) => {
        const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
        if (!isDesktop) return;
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg max-h-[90vh] overflow-y-auto ${isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'}`}
      >
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 sticky top-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>Client</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Manage client information</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <form onSubmit={onSave} className='px-6 py-6 space-y-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='admin-label'>Name *</label>
              <input type='text' name='name' value={form.name} onChange={handleChange} required className='admin-input' placeholder='Client name' />
            </div>
            <div>
              <label className='admin-label'>Phone *</label>
              <input type='tel' name='phone' value={form.phone} onChange={handleChange} required className='admin-input' placeholder='Phone number' />
            </div>
            <div className='sm:col-span-2'>
              <label className='admin-label'>Email</label>
              <input type='email' name='email' value={form.email} onChange={handleChange} className='admin-input' placeholder='email@example.com' />
            </div>
            <div className='sm:col-span-2'>
              <label className='admin-label'>Address</label>
              <input type='text' name='address' value={form.address} onChange={handleChange} className='admin-input' placeholder='Street address' />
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
              Save Client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
