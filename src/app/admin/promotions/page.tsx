'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { createPromotion, getAllProductsAdmin, getAllPromotions, updatePromotion } from '@/lib/firestore';
import type { MaterialType, Product, Promotion } from '@/types';
import { HiPlus, HiX } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';

const MATERIAL_TYPES: MaterialType[] = ['granite', 'marble', 'quartz', 'quartzite', 'limestone', 'travertine', 'sandstone', 'slate', 'onyx', 'coral_stone', 'flagstone', 'other'];
const PRICING_MODE_OPTIONS: Array<'sqft' | 'sheet' | 'unit' | 'any'> = ['any', 'sqft', 'sheet', 'unit'];

export default function AdminPromotionsPage() {
  return (
    <AdminShell title='Promotions'>
      <PromotionsContent />
    </AdminShell>
  );
}

function PromotionsContent() {
  const [promotions, setPromotions] = useState<Promotion[]>(() => getCache<Promotion[]>(CACHE_KEYS.PROMOTIONS) ?? []);
  const [products, setProducts] = useState<Product[]>(() => getCache<Product[]>(CACHE_KEYS.PRODUCTS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.PROMOTIONS));
  const [formOpen, setFormOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'popup' as const,
    active: true,
    discountType: 'percent' as 'percent' | 'fixed_ttd',
    discountValue: '',
    minLineAmountTTD: '',
    popupMessage: '',
    productIds: [] as string[],
    targetMaterialTypes: [] as MaterialType[],
    targetPricingModes: ['any'] as Array<'sqft' | 'sheet' | 'unit' | 'any'>,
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
      const [promotionData, productData] = await Promise.all([getAllPromotions(), getAllProductsAdmin()]);
      const sorted = promotionData.sort((a: Promotion, b: Promotion) => b.createdAt - a.createdAt);
      setPromotions(sorted);
      setProducts(productData);
      setCache(CACHE_KEYS.PROMOTIONS, sorted);
      setCache(CACHE_KEYS.PRODUCTS, productData);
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
      type: 'popup',
      active: true,
      discountType: 'percent',
      discountValue: '',
      minLineAmountTTD: '',
      popupMessage: '',
      productIds: [],
      targetMaterialTypes: [],
      targetPricingModes: ['any'],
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
        discountType: form.discountType,
        discountValue: Number(form.discountValue) || 0,
        minLineAmountTTD: form.minLineAmountTTD ? Number(form.minLineAmountTTD) : undefined,
        popupMessage: form.popupMessage || form.message,
        productIds: form.productIds,
        targetMaterialTypes: form.targetMaterialTypes,
        targetPricingModes: form.targetPricingModes,
      };

      if (editingId) {
        await updatePromotion(editingId, data);
        toast.success('Promotion updated successfully');
      } else {
        await createPromotion(data);
        toast.success('Promotion created successfully');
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
          <p className='text-admin-text-secondary text-sm'>Manage popup promotions and promotional messages.</p>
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

      {formOpen && <EditModal form={form} setForm={setForm} onSave={handleSave} onClose={closeModal} isClosing={isClosing} products={products} />}
    </div>
  );
}

function EditModal({
  form,
  setForm,
  onSave,
  onClose,
  isClosing,
  products,
}: {
  form: any;
  setForm: (form: any) => void;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  isClosing: boolean;
  products: Product[];
}) {
  const [productSearch, setProductSearch] = useState('');
  const [debouncedProductSearch, setDebouncedProductSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedProductSearch(productSearch.trim().toLowerCase()), 250);
    return () => clearTimeout(timer);
  }, [productSearch]);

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
    const { name, value, type } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value });
  };

  const filteredProducts = products.filter((product) => {
    if (!debouncedProductSearch) return true;
    return product.name.toLowerCase().includes(debouncedProductSearch) || product.materialType.toLowerCase().includes(debouncedProductSearch);
  });

  const toggleProduct = (productId: string) => {
    const selected = new Set<string>(form.productIds ?? []);
    if (selected.has(productId)) selected.delete(productId);
    else selected.add(productId);
    setForm({ ...form, productIds: Array.from(selected) });
  };

  const toggleMaterialType = (materialType: MaterialType) => {
    const selected = new Set<MaterialType>(form.targetMaterialTypes ?? []);
    if (selected.has(materialType)) selected.delete(materialType);
    else selected.add(materialType);
    setForm({ ...form, targetMaterialTypes: Array.from(selected) });
  };

  const togglePricingMode = (mode: 'sqft' | 'sheet' | 'unit' | 'any') => {
    const selected = new Set<'sqft' | 'sheet' | 'unit' | 'any'>(form.targetPricingModes ?? ['any']);

    if (mode === 'any') {
      setForm({ ...form, targetPricingModes: ['any'] });
      return;
    }

    if (selected.has(mode)) selected.delete(mode);
    else selected.add(mode);

    selected.delete('any');

    const next = Array.from(selected);
    setForm({ ...form, targetPricingModes: next.length > 0 ? next : ['any'] });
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
            <label className='admin-label'>Popup Message</label>
            <textarea name='popupMessage' value={form.popupMessage} onChange={handleChange} rows={2} className='admin-input resize-none' placeholder='Optional popup-specific message' />
          </div>
          <div>
            <label className='admin-label'>Display Type *</label>
            <select name='type' value={form.type} onChange={handleChange} className='admin-input'>
              <option value='popup'>Popup</option>
            </select>
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
            <div>
              <label className='admin-label'>Discount Type *</label>
              <select name='discountType' value={form.discountType} onChange={handleChange} className='admin-input'>
                <option value='percent'>Percent</option>
                <option value='fixed_ttd'>Fixed TTD</option>
              </select>
            </div>
            <div>
              <label className='admin-label'>Discount Value *</label>
              <input
                type='number'
                name='discountValue'
                value={form.discountValue}
                onChange={handleChange}
                required
                className='admin-input'
                min='0'
                step={form.discountType === 'percent' ? '0.01' : '1'}
                placeholder={form.discountType === 'percent' ? 'e.g. 10' : 'e.g. 250'}
              />
            </div>
            <div>
              <label className='admin-label'>Min Line Amount (TTD)</label>
              <input type='number' name='minLineAmountTTD' value={form.minLineAmountTTD} onChange={handleChange} className='admin-input' min='0' step='1' placeholder='Optional' />
            </div>
          </div>

          <div>
            <label className='admin-label'>Target Pricing Modes</label>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
              {PRICING_MODE_OPTIONS.map((mode) => (
                <label key={mode} className='flex items-center gap-2 text-sm text-admin-text-secondary capitalize'>
                  <input type='checkbox' checked={(form.targetPricingModes ?? ['any']).includes(mode)} onChange={() => togglePricingMode(mode)} />
                  {mode === 'sqft' ? 'Sq Ft' : mode === 'sheet' ? 'Sheet' : mode === 'unit' ? 'Unit' : 'Any'}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className='admin-label'>Target Material Types</label>
            <div className='grid grid-cols-2 sm:grid-cols-3 gap-2'>
              {MATERIAL_TYPES.map((materialType) => (
                <label key={materialType} className='flex items-center gap-2 text-sm text-admin-text-secondary'>
                  <input type='checkbox' checked={(form.targetMaterialTypes ?? []).includes(materialType)} onChange={() => toggleMaterialType(materialType)} />
                  {materialType.replace(/_/g, ' ')}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className='admin-label'>Target Products</label>
            <input type='text' value={productSearch} onChange={(e) => setProductSearch(e.target.value)} className='admin-input mb-2' placeholder='Search by product name or material type...' />
            <div className='max-h-52 overflow-y-auto rounded-lg border border-admin-border-subtle p-2 space-y-1'>
              {filteredProducts.map((product) => (
                <label key={product.id} className='flex items-start gap-2 px-2 py-1.5 rounded hover:bg-admin-surface-2 cursor-pointer'>
                  <input type='checkbox' checked={(form.productIds ?? []).includes(product.id)} onChange={() => toggleProduct(product.id)} className='mt-0.5' />
                  <div className='min-w-0'>
                    <p className='text-sm text-admin-text-primary truncate'>{product.name}</p>
                    <p className='text-xs text-admin-text-muted'>{product.materialType.replace(/_/g, ' ')}</p>
                  </div>
                </label>
              ))}
            </div>
            <p className='text-xs text-admin-text-muted mt-1'>{(form.productIds ?? []).length} targeted product(s)</p>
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
