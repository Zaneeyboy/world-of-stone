'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminShell from '@/components/admin/AdminShell';
import { getAllProductsAdmin, updateProduct, deleteProduct, createProduct, generateSlug } from '@/lib/firestore';
import type { Product, MaterialType, AvailabilityStatus, ProductVisibility, ProductFinish, ProductTag } from '@/types';
import { HiPencil, HiTrash, HiEye, HiEyeOff, HiPlus, HiX, HiSearch, HiChevronDown } from 'react-icons/hi';
import ImageUploader from '@/components/ImageUploader';

const MATERIAL_TYPES: MaterialType[] = ['granite', 'marble', 'quartz', 'quartzite', 'limestone', 'travertine', 'sandstone', 'slate', 'onyx', 'coral_stone', 'flagstone', 'other'];

const MATERIAL_LABELS: Record<MaterialType, string> = {
  granite: 'Granite',
  marble: 'Marble',
  quartz: 'Quartz',
  quartzite: 'Quartzite',
  limestone: 'Limestone',
  travertine: 'Travertine',
  sandstone: 'Sandstone',
  slate: 'Slate',
  onyx: 'Onyx',
  coral_stone: 'Coral Stone',
  flagstone: 'Flagstone',
  other: 'Other',
};

const PRODUCT_CATEGORIES = ['kitchen-tops', 'walls', 'flooring', 'bathrooms', 'outdoor', 'stairs', 'fireplaces', 'decorative', 'other'];

const CATEGORY_LABELS: Record<string, string> = {
  'kitchen-tops': 'Kitchen Countertops',
  walls: 'Wall Cladding',
  flooring: 'Flooring',
  bathrooms: 'Bathrooms',
  outdoor: 'Outdoor/Exterior',
  stairs: 'Stairs & Steps',
  fireplaces: 'Fireplaces',
  decorative: 'Decorative',
  other: 'Other',
};

const PRODUCT_FINISHES: ProductFinish[] = ['polished', 'honed', 'brushed', 'flamed', 'riven', 'other'];

const FINISH_LABELS: Record<ProductFinish, string> = {
  polished: 'Polished (High Gloss)',
  honed: 'Honed (Matte)',
  brushed: 'Brushed (Textured)',
  flamed: 'Flamed (Rough)',
  riven: 'Riven (Split Face)',
  other: 'Other',
};

const VISIBILITY_OPTIONS: Array<{ value: ProductVisibility; label: string; description: string }> = [
  { value: 'public', label: 'Public', description: 'Live on catalog, visible to all' },
  { value: 'draft', label: 'Draft', description: 'Work in progress, not visible' },
  { value: 'coming-soon', label: 'Coming Soon', description: 'Available soon, shown as upcoming' },
  { value: 'out-of-stock', label: 'Out of Stock', description: 'Temporarily unavailable' },
  { value: 'hidden', label: 'Hidden', description: 'Archived or discontinued' },
];

/** Styled select with a custom chevron arrow */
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

/** Extract Cloudflare image ID from a delivery URL */
function extractCfId(url: string): string | null {
  const match = url.match(/imagedelivery\.net\/[^/]+\/([a-zA-Z0-9_-]+)/);
  return match?.[1] ?? null;
}

/** Fire-and-forget delete of all CF images for a set of delivery URLs */
async function deleteCfImages(imageUrls: string[]): Promise<void> {
  const ids = imageUrls.map(extractCfId).filter(Boolean) as string[];
  await Promise.allSettled(ids.map((id) => fetch(`/api/upload?id=${encodeURIComponent(id)}`, { method: 'DELETE' })));
}

const emptyForm = {
  name: '',
  description: '',
  materialType: 'granite' as MaterialType,
  color: '',
  colorTags: '',
  countryOfOrigin: '',
  price: '',
  pricePerSqFt: '',
  pricePerSheet: '',
  priceUnit: 'per sq ft',
  availability: 'in_stock' as Product['availability'],
  useCases: '',
  featured: false,
  hidden: false,
  images: [] as string[],
  rankOrder: '0',

  // Phase 3 new fields
  visibility: 'public' as ProductVisibility,
  categories: [] as string[],
  tags: [] as ProductTag[],
  finish: 'polished' as ProductFinish,
  durabilityRating: '',
  maintenanceNotes: '',
  origin: '',

  // Dimensions
  dimensionLength: '',
  dimensionWidth: '',
  dimensionThickness: '',

  // Availability details
  restockDate: '',
  leadTimeDays: '',
  quantity: '',
};

type FormData = typeof emptyForm;

export default function AdminProductsPage() {
  return (
    <AdminShell title='Products'>
      <ProductsContent />
    </AdminShell>
  );
}

function ProductsContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Filter state
  const [search, setSearch] = useState('');
  const [filterMaterial, setFilterMaterial] = useState<MaterialType | ''>('');
  const [filterVisibility, setFilterVisibility] = useState<'all' | 'visible' | 'hidden'>('all');

  // Bulk select
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Derived filtered list
  const filteredProducts = products.filter((p) => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterMaterial && p.materialType !== filterMaterial) return false;
    if (filterVisibility === 'visible' && p.hidden) return false;
    if (filterVisibility === 'hidden' && !p.hidden) return false;
    return true;
  });

  const allSelected = filteredProducts.length > 0 && filteredProducts.every((p) => selected.has(p.id));

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredProducts.map((p) => p.id)));
    }
  }

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await getAllProductsAdmin();
      setProducts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const openNew = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (product: Product) => {
    setForm({
      name: product.name,
      description: product.description,
      materialType: product.materialType,
      color: product.color,
      colorTags: product.colorTags.join(', '),
      countryOfOrigin: product.countryOfOrigin ?? '',
      price: product.price?.toString() ?? '',
      pricePerSqFt: product.pricePerSqFt?.toString() ?? '',
      pricePerSheet: product.pricePerSheet?.toString() ?? '',
      priceUnit: product.priceUnit ?? 'per sq ft',
      availability: product.availability,
      useCases: product.useCases.join(', '),
      featured: product.featured,
      hidden: product.hidden,
      images: product.images,
      rankOrder: product.rankOrder?.toString() ?? '0',

      // Phase 3 fields
      visibility: product.visibility ?? 'public',
      categories: product.categories ?? [],
      tags: product.tags ?? [],
      finish: product.finish ?? 'polished',
      durabilityRating: product.durabilityRating?.toString() ?? '',
      maintenanceNotes: product.maintenanceNotes ?? '',
      origin: product.origin ?? '',

      // Dimensions
      dimensionLength: product.dimensions?.length?.toString() ?? '',
      dimensionWidth: product.dimensions?.width?.toString() ?? '',
      dimensionThickness: product.dimensions?.thickness?.toString() ?? '',

      // Availability details
      restockDate: product.availabilityDetails?.restockDate ? new Date(product.availabilityDetails.restockDate).toISOString().split('T')[0] : '',
      leadTimeDays: product.availabilityDetails?.leadTimeDays?.toString() ?? '',
      quantity: product.availabilityDetails?.quantity?.toString() ?? '',
    });
    setEditingId(product.id);
    setFormOpen(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleCategoryToggle = (category: string) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(category) ? prev.categories.filter((c) => c !== category) : [...prev.categories, category],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = generateSlug(form.name);

      // Build dimensions object if any values are provided
      const dimensions =
        form.dimensionLength || form.dimensionWidth || form.dimensionThickness
          ? {
              length: form.dimensionLength ? Number(form.dimensionLength) : undefined,
              width: form.dimensionWidth ? Number(form.dimensionWidth) : undefined,
              thickness: form.dimensionThickness ? Number(form.dimensionThickness) : undefined,
              area: undefined,
            }
          : undefined;

      // Build availability details object if any values are provided
      const availabilityDetails =
        form.restockDate || form.leadTimeDays || form.quantity
          ? {
              status: form.availability as AvailabilityStatus,
              restockDate: form.restockDate ? new Date(form.restockDate).getTime() : undefined,
              leadTimeDays: form.leadTimeDays ? Number(form.leadTimeDays) : undefined,
              quantity: form.quantity ? Number(form.quantity) : undefined,
            }
          : undefined;

      const data = {
        name: form.name,
        slug,
        description: form.description,
        materialType: form.materialType,
        color: form.color,
        colorTags: form.colorTags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        price: form.price ? Number(form.price) : null,
        pricePerSqFt: form.pricePerSqFt ? Number(form.pricePerSqFt) : null,
        pricePerSheet: form.pricePerSheet ? Number(form.pricePerSheet) : null,
        priceUnit: form.priceUnit || 'per sq ft',
        availability: form.availability,
        useCases: form.useCases
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        countryOfOrigin: form.countryOfOrigin.trim() || undefined,
        featured: form.featured,
        hidden: form.hidden,
        images: form.images,
        rankOrder: Number(form.rankOrder) || 0,

        // Phase 3 fields
        visibility: form.visibility,
        categories: form.categories,
        tags: form.tags,
        finish: form.finish,
        durabilityRating: form.durabilityRating ? Number(form.durabilityRating) : undefined,
        maintenanceNotes: form.maintenanceNotes.trim() || undefined,
        origin: form.origin.trim() || undefined,
        dimensions,
        availabilityDetails,
      };

      if (editingId) {
        await updateProduct(editingId, data);
      } else {
        await createProduct(data);
      }

      setFormOpen(false);
      await loadProducts();
    } catch (err) {
      console.error(err);
      alert('Failed to save product. Check console.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHide = async (product: Product) => {
    await updateProduct(product.id, { hidden: !product.hidden });
    await loadProducts();
  };

  const handleAvailabilityChange = async (product: Product, availability: AvailabilityStatus) => {
    await updateProduct(product.id, { availability });
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, availability } : p)));
  };

  const handleDelete = async (id: string) => {
    const product = products.find((p) => p.id === id);
    if (product?.images?.length) await deleteCfImages(product.images);
    await deleteProduct(id);
    setDeleteConfirm(null);
    await loadProducts();
  };

  const handleBulkHide = async () => {
    await Promise.all([...selected].map((id) => updateProduct(id, { hidden: true })));
    setSelected(new Set());
    await loadProducts();
  };

  const handleBulkShow = async () => {
    await Promise.all([...selected].map((id) => updateProduct(id, { hidden: false })));
    setSelected(new Set());
    await loadProducts();
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selected.size} product${selected.size !== 1 ? 's' : ''}? This cannot be undone.`)) return;
    setBulkDeleting(true);
    try {
      const toDelete = products.filter((p) => selected.has(p.id));
      await Promise.allSettled(toDelete.map((p) => deleteCfImages(p.images ?? [])));
      await Promise.all([...selected].map((id) => deleteProduct(id)));
      setSelected(new Set());
      await loadProducts();
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <div className='max-w-7xl mx-auto px-6 py-8'>
      {/* Page header */}
      <div className='flex items-center justify-between mb-8'>
        <p className='text-foreground-muted text-sm'>Add, edit, and manage your stone catalog.</p>
        <button onClick={openNew} className='flex items-center gap-2 px-4 py-2 bg-gold text-background text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors'>
          <HiPlus size={14} />
          Add Product
        </button>
      </div>
      {/* Product form modal */}
      {formOpen && (
        <div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/85 backdrop-blur-md p-4'>
          <div className='w-full max-w-3xl bg-surface border border-border/60 my-8 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden'>
            {/* Gold shimmer line */}
            <div className='h-px bg-linear-to-r from-transparent via-gold/40 to-transparent' />

            {/* Modal header */}
            <div className='flex items-center justify-between px-6 py-5 border-b border-border/60 bg-linear-to-br from-surface to-background/50'>
              <div>
                <h2 className='font-display text-xl font-semibold'>{editingId ? 'Edit Product' : 'New Product'}</h2>
                <p className='text-xs text-foreground-muted mt-0.5'>Fill in the details below to {editingId ? 'update this' : 'add a new'} product.</p>
              </div>
              <button
                onClick={() => setFormOpen(false)}
                className='w-9 h-9 flex items-center justify-center text-foreground-muted hover:text-foreground bg-white/5 hover:bg-white/10 rounded-xl transition-all'
              >
                <HiX size={17} />
              </button>
            </div>

            <form onSubmit={handleSave} className='divide-y divide-border/50'>
              {/* ── Basic Details ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Basic Details</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>Product Name *</label>
                    <input name='name' value={form.name} onChange={handleChange} required className='admin-input' placeholder='Black Galaxy Granite' />
                  </div>
                  <div>
                    <label className='admin-label'>Material Type *</label>
                    <FormSelect name='materialType' value={form.materialType} onChange={handleChange}>
                      {MATERIAL_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {MATERIAL_LABELS[t]}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                  <div>
                    <label className='admin-label'>Availability</label>
                    <FormSelect name='availability' value={form.availability} onChange={handleChange}>
                      <option value='in_stock'>In Stock</option>
                      <option value='limited'>Limited Stock</option>
                      <option value='by_order'>By Order</option>
                      <option value='out_of_stock'>Out of Stock</option>
                    </FormSelect>
                  </div>
                  <div>
                    <label className='admin-label'>Primary Color</label>
                    <input name='color' value={form.color} onChange={handleChange} className='admin-input' placeholder='Black with gold flecks' />
                  </div>
                  <div>
                    <label className='admin-label'>Country of Origin</label>
                    <input name='countryOfOrigin' value={form.countryOfOrigin} onChange={handleChange} className='admin-input' placeholder='Italy, India, Brazil…' />
                  </div>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>
                      Color Tags <span className='text-foreground-muted font-normal normal-case tracking-normal'>— comma-separated</span>
                    </label>
                    <input name='colorTags' value={form.colorTags} onChange={handleChange} className='admin-input' placeholder='black, gold, dark, veined' />
                  </div>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>
                      Use Cases <span className='text-foreground-muted font-normal normal-case tracking-normal'>— comma-separated</span>
                    </label>
                    <input name='useCases' value={form.useCases} onChange={handleChange} className='admin-input' placeholder='kitchen countertops, flooring, wall cladding, bathroom' />
                  </div>
                  <div className='sm:col-span-2'>
                    <label className='admin-label'>Description</label>
                    <textarea
                      name='description'
                      value={form.description}
                      onChange={handleChange}
                      rows={3}
                      className='admin-input resize-none'
                      placeholder="Describe the stone's finish, veining pattern, and best applications…"
                    />
                  </div>
                </div>
              </div>

              {/* ── Pricing ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Pricing (TTD)</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4'>
                  <div>
                    <label className='admin-label'>Per Sq Ft</label>
                    <input type='number' name='pricePerSqFt' value={form.pricePerSqFt} onChange={handleChange} className='admin-input' placeholder='120' />
                  </div>
                  <div>
                    <label className='admin-label'>Per Sheet</label>
                    <input type='number' name='pricePerSheet' value={form.pricePerSheet} onChange={handleChange} className='admin-input' placeholder='4500' />
                  </div>
                  <div>
                    <label className='admin-label'>Custom Price</label>
                    <input type='number' name='price' value={form.price} onChange={handleChange} className='admin-input' placeholder='850' />
                  </div>
                  <div>
                    <label className='admin-label'>Custom Unit</label>
                    <input name='priceUnit' value={form.priceUnit} onChange={handleChange} className='admin-input' placeholder='per sq ft' />
                  </div>
                </div>
              </div>

              {/* ── Visibility & Categories (NEW) ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Visibility &amp; Categories</p>
                <div className='bg-white/2 rounded-xl p-4 space-y-4'>
                  <div>
                    <label className='admin-label'>Visibility Status *</label>
                    <FormSelect name='visibility' value={form.visibility} onChange={handleChange}>
                      {VISIBILITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label} — {opt.description}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                  <div>
                    <label className='admin-label mb-2 block'>Product Categories</label>
                    <div className='grid grid-cols-2 sm:grid-cols-3 gap-3'>
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <label key={cat} className='flex items-center gap-2 cursor-pointer select-none'>
                          <input type='checkbox' checked={form.categories.includes(cat)} onChange={() => handleCategoryToggle(cat)} className='accent-gold w-4 h-4 rounded' />
                          <span className='text-sm'>{CATEGORY_LABELS[cat]}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Product Specifications (NEW) ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Product Specifications</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div>
                    <label className='admin-label'>Finish Type</label>
                    <FormSelect name='finish' value={form.finish} onChange={handleChange}>
                      {PRODUCT_FINISHES.map((f) => (
                        <option key={f} value={f}>
                          {FINISH_LABELS[f]}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                  <div>
                    <label className='admin-label'>Durability Rating (1-10, Mohs)</label>
                    <input type='number' name='durabilityRating' value={form.durabilityRating} onChange={handleChange} className='admin-input' placeholder='7' min='1' max='10' />
                  </div>
                  <div>
                    <label className='admin-label'>Origin / Source</label>
                    <input name='origin' value={form.origin} onChange={handleChange} className='admin-input' placeholder='e.g., Italy, India, Brazil' />
                  </div>
                  <div>
                    <label className='admin-label'>Maintenance Notes</label>
                    <input name='maintenanceNotes' value={form.maintenanceNotes} onChange={handleChange} className='admin-input' placeholder='e.g., Seal annually, avoid acidic cleaners' />
                  </div>
                </div>
              </div>

              {/* ── Dimensions (NEW) ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Dimensions (Optional)</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4'>
                  <div>
                    <label className='admin-label'>Length (mm)</label>
                    <input type='number' name='dimensionLength' value={form.dimensionLength} onChange={handleChange} className='admin-input' placeholder='2000' />
                  </div>
                  <div>
                    <label className='admin-label'>Width (mm)</label>
                    <input type='number' name='dimensionWidth' value={form.dimensionWidth} onChange={handleChange} className='admin-input' placeholder='1000' />
                  </div>
                  <div>
                    <label className='admin-label'>Thickness (mm)</label>
                    <input type='number' name='dimensionThickness' value={form.dimensionThickness} onChange={handleChange} className='admin-input' placeholder='30' />
                  </div>
                </div>
              </div>

              {/* ── Availability Details (NEW) ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Availability Details (Optional)</p>
                <div className='bg-white/2 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4'>
                  <div>
                    <label className='admin-label'>Restock Date</label>
                    <input type='date' name='restockDate' value={form.restockDate} onChange={handleChange} className='admin-input' />
                  </div>
                  <div>
                    <label className='admin-label'>Lead Time (days)</label>
                    <input type='number' name='leadTimeDays' value={form.leadTimeDays} onChange={handleChange} className='admin-input' placeholder='14' />
                  </div>
                  <div>
                    <label className='admin-label'>Quantity Available</label>
                    <input type='number' name='quantity' value={form.quantity} onChange={handleChange} className='admin-input' placeholder='5' />
                  </div>
                </div>
              </div>

              {/* ── Visibility & Display Priority ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Visibility &amp; Display Priority</p>
                <div className='bg-white/2 rounded-xl p-4 space-y-4'>
                  <div className='flex flex-wrap items-center gap-5'>
                    <label className='flex items-center gap-2.5 cursor-pointer text-sm select-none'>
                      <input type='checkbox' name='featured' checked={form.featured} onChange={handleChange} className='accent-gold w-4 h-4 rounded' />
                      <span>Featured</span>
                      <span className='text-foreground-muted text-xs'>(shown on homepage)</span>
                    </label>
                    <label className='flex items-center gap-2.5 cursor-pointer text-sm select-none'>
                      <input type='checkbox' name='hidden' checked={form.hidden} onChange={handleChange} className='accent-gold w-4 h-4 rounded' />
                      <span>Hidden</span>
                      <span className='text-foreground-muted text-xs'>(invisible to public)</span>
                    </label>
                  </div>
                  <div className='flex items-start gap-3 pt-1 border-t border-border/40'>
                    <div>
                      <label className='admin-label mb-1'>Display Priority</label>
                      <input type='number' name='rankOrder' value={form.rankOrder} onChange={handleChange} className='admin-input w-24 text-center' placeholder='0' />
                    </div>
                    <p className='text-xs text-foreground-muted mt-6 leading-relaxed'>
                      Controls sort order in the catalog. A lower number appears earlier — set&nbsp;<strong className='text-foreground/70'>1</strong> to pin a product to the top, or leave at&nbsp;
                      <strong className='text-foreground/70'>0</strong> for default (newest first).
                    </p>
                  </div>
                </div>
              </div>

              {/* ── Images ── */}
              <div className='px-6 py-6 space-y-4'>
                <p className='text-[10px] text-gold uppercase tracking-[0.18em] font-semibold'>Images</p>
                <div className='bg-white/2 rounded-xl p-4'>
                  <ImageUploader
                    label='Up to 3 images — the first is used as the main display image'
                    value={form.images}
                    onChange={(urls) => setForm((prev) => ({ ...prev, images: urls }))}
                    maxImages={3}
                  />
                </div>
              </div>

              {/* ── Actions ── */}
              <div className='flex gap-3 px-6 py-5 bg-background/30'>
                <button
                  type='submit'
                  disabled={saving}
                  className='px-7 py-2.5 bg-gold hover:bg-gold-light text-background text-sm font-semibold tracking-wide rounded-lg transition-all shadow-md shadow-gold/20 disabled:opacity-60'
                >
                  {saving ? 'Saving…' : editingId ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type='button'
                  onClick={() => setFormOpen(false)}
                  className='px-5 py-2.5 border border-border/60 hover:border-foreground-muted/40 text-sm text-foreground-muted hover:text-foreground rounded-lg transition-all'
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className='flex flex-wrap items-center gap-3 mb-6'>
        <div className='relative flex-1 min-w-45'>
          <HiSearch size={14} className='absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none' />
          <input className='admin-input pl-8' placeholder='Search products…' value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className='relative'>
          <select className='admin-input w-auto appearance-none pr-8 cursor-pointer' value={filterMaterial} onChange={(e) => setFilterMaterial(e.target.value as MaterialType | '')}>
            <option value=''>All materials</option>
            {MATERIAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {MATERIAL_LABELS[t]}
              </option>
            ))}
          </select>
          <div className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground-muted'>
            <HiChevronDown size={13} />
          </div>
        </div>
        <div className='flex border border-border rounded overflow-hidden text-xs'>
          {(['all', 'visible', 'hidden'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilterVisibility(v)}
              className={`px-3 py-2 capitalize transition-colors ${filterVisibility === v ? 'bg-gold text-black font-semibold' : 'text-foreground-muted hover:text-foreground'}`}
            >
              {v}
            </button>
          ))}
        </div>
        <span className='text-xs text-foreground-muted ml-auto'>
          {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className='flex items-center gap-3 px-4 py-2.5 bg-surface border border-gold/30 rounded mb-4'>
          <span className='text-sm text-foreground-muted'>{selected.size} selected</span>
          <div className='flex gap-2 ml-auto'>
            <button onClick={handleBulkShow} className='px-3 py-1.5 text-xs border border-border hover:border-gold text-foreground-muted hover:text-gold rounded transition-colors'>
              Show
            </button>
            <button onClick={handleBulkHide} className='px-3 py-1.5 text-xs border border-border hover:border-gold text-foreground-muted hover:text-gold rounded transition-colors'>
              Hide
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className='px-3 py-1.5 text-xs border border-red-800 text-red-400 hover:bg-red-900/30 rounded transition-colors disabled:opacity-50'
            >
              {bulkDeleting ? 'Deleting…' : 'Delete'}
            </button>
            <button onClick={() => setSelected(new Set())} className='px-3 py-1.5 text-xs text-foreground-muted hover:text-foreground transition-colors'>
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Products table */}
      {loading ? (
        <div className='flex items-center justify-center py-20'>
          <div className='w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin' />
        </div>
      ) : products.length === 0 ? (
        <div className='py-20 text-center border border-border'>
          <p className='text-foreground-muted text-sm mb-4'>No products yet.</p>
          <button onClick={openNew} className='px-5 py-2 border border-gold text-gold hover:bg-gold hover:text-background text-sm transition-colors'>
            Add First Product
          </button>
        </div>
      ) : (
        <div className='border border-border overflow-hidden'>
          <table className='w-full text-sm'>
            <thead className='bg-surface border-b border-border'>
              <tr>
                <th className='px-4 py-3 w-10'>
                  <input type='checkbox' checked={allSelected} onChange={toggleSelectAll} className='accent-gold cursor-pointer' />
                </th>
                <th className='text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-muted'>Name</th>
                <th className='text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-muted hidden md:table-cell'>Type</th>
                <th className='text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-muted hidden lg:table-cell'>Availability</th>
                <th className='text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-muted hidden sm:table-cell'>Views</th>
                <th className='text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-muted'>Status</th>
                <th className='text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-muted'>Actions</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-border'>
              {filteredProducts.map((product) => (
                <tr key={product.id} className={`hover:bg-surface transition-colors ${product.hidden ? 'opacity-50' : ''}`}>
                  <td className='px-4 py-3'>
                    <input type='checkbox' checked={selected.has(product.id)} onChange={() => toggleSelect(product.id)} className='accent-gold cursor-pointer' />
                  </td>
                  <td className='px-4 py-3'>
                    <div>
                      <p className='font-medium'>{product.name}</p>
                      {product.featured && <span className='text-[10px] text-gold uppercase tracking-wider'>Featured</span>}
                    </div>
                  </td>
                  <td className='px-4 py-3 text-foreground-muted capitalize hidden md:table-cell'>{product.materialType}</td>
                  <td className='px-4 py-3 hidden lg:table-cell'>
                    <select
                      value={product.availability}
                      onChange={(e) => handleAvailabilityChange(product, e.target.value as AvailabilityStatus)}
                      className='text-xs bg-background border border-border text-foreground px-2 py-1 rounded outline-none focus:border-gold transition-colors'
                    >
                      <option value='in_stock'>In Stock</option>
                      <option value='limited'>Limited</option>
                      <option value='by_order'>By Order</option>
                      <option value='out_of_stock'>Out of Stock</option>
                    </select>
                  </td>
                  <td className='px-4 py-3 text-foreground-muted hidden sm:table-cell'>{product.viewCount}</td>
                  <td className='px-4 py-3'>
                    <span className={`text-[11px] font-medium ${product.hidden ? 'text-foreground-muted' : 'text-emerald-400'}`}>{product.hidden ? 'Hidden' : 'Visible'}</span>
                  </td>
                  <td className='px-4 py-3'>
                    <div className='flex items-center gap-2 justify-end'>
                      <Link href={`/product/${product.slug}`} target='_blank' className='p-1.5 text-foreground-muted hover:text-foreground transition-colors' title='View'>
                        <HiEye size={16} />
                      </Link>
                      <button onClick={() => handleToggleHide(product)} className='p-1.5 text-foreground-muted hover:text-gold transition-colors' title={product.hidden ? 'Show' : 'Hide'}>
                        {product.hidden ? <HiEye size={16} /> : <HiEyeOff size={16} />}
                      </button>
                      <button onClick={() => openEdit(product)} className='p-1.5 text-foreground-muted hover:text-gold transition-colors' title='Edit'>
                        <HiPencil size={16} />
                      </button>
                      <button onClick={() => setDeleteConfirm(product.id)} className='p-1.5 text-foreground-muted hover:text-red-400 transition-colors' title='Delete'>
                        <HiTrash size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete confirm dialog */}
      {deleteConfirm && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4'>
          <div className='bg-surface border border-border p-6 max-w-sm w-full'>
            <h3 className='font-display text-xl font-semibold mb-2'>Delete Product?</h3>
            <p className='text-sm text-foreground-muted mb-6'>This action cannot be undone. The product and all associated data will be permanently deleted.</p>
            <div className='flex gap-3'>
              <button onClick={() => handleDelete(deleteConfirm)} className='px-5 py-2 bg-red-900 hover:bg-red-800 text-red-100 text-sm font-semibold transition-colors'>
                Delete Permanently
              </button>
              <button onClick={() => setDeleteConfirm(null)} className='px-5 py-2 border border-border text-sm hover:border-foreground-muted transition-colors'>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin input styles via Tailwind @apply workaround */}
      <style>{`
        .admin-label { display: block; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--foreground-muted); margin-bottom: 6px; }
        .admin-input { width: 100%; background: var(--background); border: 1px solid var(--border); color: var(--foreground); font-size: 14px; padding: 10px 14px; outline: none; border-radius: 8px; transition: border-color 0.2s, box-shadow 0.2s; }
        .admin-input:focus { border-color: var(--gold); box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 12%, transparent); }
        .admin-input::placeholder { color: color-mix(in srgb, var(--foreground-muted) 45%, transparent); }
        select.admin-input { appearance: none; }
        select.admin-input option { background: var(--surface); }
      `}</style>
    </div>
  );
}
