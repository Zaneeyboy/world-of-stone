'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import * as Dialog from '@radix-ui/react-dialog';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { getAllProductsAdmin, updateProduct, deleteProduct, createProduct } from '@/lib/firestore';
import { PRODUCT_CATEGORIES, PRODUCT_FINISHES } from '@/lib/productConstants';
import type { Product, MaterialCharacteristics } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiPhotograph, HiStar, HiCheck } from 'react-icons/hi';
import { HiLink, HiShare } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';
import Image from 'next/image';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';

export default function AdminProductsPage() {
  return (
    <AdminShell title='Products'>
      <ProductsContent />
    </AdminShell>
  );
}

/* ─────────────────────────────────────────────────────────
   Image staging helpers — upload to Cloudflare only on save
───────────────────────────────────────────────────────── */

const ACCOUNT_HASH = process.env.NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_HASH ?? '';

function buildDeliveryUrl(id: string) {
  return `https://imagedelivery.net/${ACCOUNT_HASH}/${id}/public`;
}

async function uploadSingleFile(file: File): Promise<string> {
  const headers = await getFirebaseAuthHeaders();
  const res = await fetch('/api/upload', { method: 'POST', headers });
  if (!res.ok) throw new Error('Failed to get upload URL');
  const { uploadURL, id } = (await res.json()) as { uploadURL: string; id: string };
  const body = new FormData();
  body.append('file', file);
  const up = await fetch(uploadURL, { method: 'POST', body });
  if (!up.ok) throw new Error('Cloudflare upload failed');
  return buildDeliveryUrl(id);
}

/** Upload any new files; existing Cloudflare URLs are returned as-is */
async function commitImages(images: StagedImage[]): Promise<string[]> {
  return Promise.all(
    images.map(async (img) => {
      if (img.file) return uploadSingleFile(img.file);
      return img.url; // already a Cloudflare URL
    }),
  );
}

/* ─────────────────────────────────────────────────────────
   Staged image manager
───────────────────────────────────────────────────────── */

interface StagedImage {
  url: string; // object URL (new) or CF URL (existing)
  file?: File; // present for newly added images
}

interface ImageManagerProps {
  images: StagedImage[];
  onChange: (images: StagedImage[]) => void;
  maxImages?: number;
}

function ImageManager({ images, onChange, maxImages = 3 }: ImageManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceIdxRef = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const canAdd = images.length < maxImages;

  const processFiles = (files: File[]) => {
    const slots = maxImages - images.length;
    if (!slots) return;
    const accepted = files.slice(0, slots).filter((f) => f.type.startsWith('image/'));
    const newItems: StagedImage[] = accepted.map((f) => ({
      url: URL.createObjectURL(f),
      file: f,
    }));
    onChange([...images, ...newItems]);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    processFiles(Array.from(e.target.files));
    e.target.value = '';
  };

  const handleReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = replaceIdxRef.current;
    if (idx === null || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    const previewUrl = URL.createObjectURL(file);
    const next = [...images];
    const old = next[idx];
    if (old.url.startsWith('blob:')) URL.revokeObjectURL(old.url);
    next[idx] = { url: previewUrl, file };
    onChange(next);
    e.target.value = '';
    replaceIdxRef.current = null;
  };

  const remove = (idx: number) => {
    const next = [...images];
    const removed = next.splice(idx, 1)[0];
    if (removed.url.startsWith('blob:')) URL.revokeObjectURL(removed.url);
    onChange(next);
  };

  const setMain = (idx: number) => {
    if (idx === 0) return;
    const next = [...images];
    const [moved] = next.splice(idx, 1);
    next.unshift(moved);
    onChange(next);
  };

  const startReplace = (idx: number) => {
    replaceIdxRef.current = idx;
    replaceRef.current?.click();
  };

  return (
    <div className='space-y-3'>
      {/* Uploaded / staged images */}
      {images.length > 0 && (
        <div className={`grid gap-3 ${images.length === 1 ? 'grid-cols-1 max-w-full sm:max-w-50' : 'grid-cols-1 sm:grid-cols-3'}`}>
          {images.map((img, idx) => (
            <div
              key={img.url}
              className={`relative group aspect-[4/3] sm:aspect-video rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                idx === 0 ? 'border-admin-accent-primary/60 ring-2 ring-admin-accent-primary/15' : 'border-admin-border-subtle hover:border-admin-border-subtle/60'
              }`}
            >
              <Image
                src={img.url}
                alt={`Product image ${idx + 1}`}
                fill
                className='object-cover transition-transform duration-300 group-hover:scale-105'
                sizes='200px'
                unoptimized={img.url.startsWith('blob:')}
              />

              {/* Cover badge */}
              {idx === 0 && (
                <div className='absolute top-2 left-2 z-10 flex items-center gap-1 bg-admin-accent-primary text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm'>
                  <HiStar size={8} />
                  Cover
                </div>
              )}

              {/* Gradient scrim */}
              <div className='absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200 pointer-events-none' />

              {/* Action bar */}
              <div className='absolute bottom-0 inset-x-0 p-2 z-10 flex gap-1.5 translate-y-0 opacity-100 md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 transition-all duration-200'>
                {idx !== 0 && (
                  <button
                    type='button'
                    onClick={() => setMain(idx)}
                    title='Set as cover'
                    className='flex-1 flex items-center justify-center gap-1 py-2 sm:py-1.5 min-h-9 sm:min-h-0 bg-admin-accent-primary hover:bg-admin-accent-primary-hover text-white text-xs sm:text-[10px] font-bold uppercase tracking-wide rounded-lg transition-colors'
                  >
                    <HiStar size={9} />
                    Cover
                  </button>
                )}
                <button
                  type='button'
                  onClick={() => startReplace(idx)}
                  title='Replace image'
                  className='flex items-center justify-center gap-1 px-3 sm:px-2.5 py-2 sm:py-1.5 min-h-9 sm:min-h-0 bg-white/15 hover:bg-white/25 text-white text-xs sm:text-[10px] font-semibold rounded-lg backdrop-blur-sm transition-colors'
                >
                  <HiPencil size={10} />
                  Change
                </button>
                <button
                  type='button'
                  onClick={() => remove(idx)}
                  title='Remove image'
                  className='flex items-center justify-center p-2 sm:p-1.5 min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 bg-red-600/80 hover:bg-red-600 text-white rounded-lg transition-colors'
                >
                  <HiX size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone */}
      {canAdd && (
        <button
          type='button'
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            processFiles(Array.from(e.dataTransfer.files));
          }}
          className={`w-full rounded-xl border-2 border-dashed transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-admin-accent-primary/50 ${
            dragOver ? 'border-admin-accent-primary bg-admin-accent-primary/5 scale-[1.01]' : 'border-admin-border-subtle hover:border-admin-accent-primary/40 hover:bg-admin-surface-2'
          }`}
        >
          <div className='flex flex-col items-center gap-2.5 py-8 px-4 text-center pointer-events-none select-none'>
            <div className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all duration-200 ${dragOver ? 'bg-admin-accent-primary/15 scale-110' : 'bg-admin-surface-2'}`}>
              <HiPhotograph size={22} className={`transition-colors duration-200 ${dragOver ? 'text-admin-accent-primary' : 'text-admin-text-muted'}`} />
            </div>
            <div>
              <p className='text-sm text-admin-text-secondary'>
                <span className='text-admin-accent-primary font-medium'>Click to upload</span> or drag &amp; drop
              </p>
              <p className='text-xs text-admin-text-muted mt-1'>
                PNG · JPG · WEBP &nbsp;·&nbsp; {maxImages - images.length} slot{maxImages - images.length !== 1 ? 's' : ''} remaining
              </p>
              {images.length === 0 && <p className='text-xs text-admin-accent-primary/60 mt-1'>First image becomes the cover photo shown in the catalog</p>}
            </div>
          </div>
        </button>
      )}

      <input ref={inputRef} type='file' accept='image/*' multiple className='hidden' onChange={handleInput} />
      <input ref={replaceRef} type='file' accept='image/*' className='hidden' onChange={handleReplace} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Form defaults
───────────────────────────────────────────────────────── */

const emptyCharacteristics: MaterialCharacteristics = {
  veining: false,
  speckled: false,
  glassParticles: false,
  crystalFilled: false,
  porous: false,
  fossils: false,
  layered: false,
  variegated: false,
  translucent: false,
  metallic: false,
};

const GENERIC_CARE_INSTRUCTIONS = `• Clean regularly with a damp cloth and mild soap
• Avoid abrasive cleaners and harsh chemicals
• Wipe spills immediately to prevent staining
• Use cutting boards and trivets to protect the surface
• Seal periodically to maintain protection (frequency depends on stone type)
• For stubborn stains, consult our team for recommended treatment
• Never use vinegar, lemon, or acidic cleaners`;

function emptyForm() {
  return {
    name: '',
    description: '',
    materialType: 'granite' as Product['materialType'],
    colorTags: [] as string[],
    colorInput: '',
    pricePerSqFt: '',
    pricePerSheet: '',
    sheetLength: '',
    sheetWidth: '',
    sheetThickness: '',
    categories: [] as string[],
    visibility: 'draft' as Product['visibility'],
    availability: 'in_stock' as Product['availability'],
    featured: false,
    finish: 'polished' as Product['finish'],
    origin: '',
    maintenanceNotes: GENERIC_CARE_INSTRUCTIONS,
    characteristics: { ...emptyCharacteristics },
    images: [] as StagedImage[],
  };
}

/* ─────────────────────────────────────────────────────────
   Main page content
───────────────────────────────────────────────────────── */

function ProductsContent() {
  const [products, setProducts] = useState<Product[]>(() => getCache<Product[]>(CACHE_KEYS.PRODUCTS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.PRODUCTS));
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = async (force = false) => {
    let hadCache = false;
    if (!force) {
      const cached = getCache<Product[]>(CACHE_KEYS.PRODUCTS);
      if (cached) {
        hadCache = true;
        setProducts(cached);
        setLoading(false);
      }
    }

    if (!hadCache || force) {
      setLoading(true);
    }

    try {
      const data = await getAllProductsAdmin();
      const sorted = data.sort((a, b) => b.createdAt - a.createdAt);
      setProducts(sorted);
      setCache(CACHE_KEYS.PRODUCTS, sorted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const getProductPublicLink = (product: Product) => {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : 'https://worldofstone.co.za');
    const pathPart = typeof product.slug === 'string' && product.slug.trim().length > 0 ? product.slug : product.id;
    return `${baseUrl}/product/${pathPart}`;
  };

  const triggerContentRevalidation = async (payload: { entity: 'products'; productPath?: string }) => {
    try {
      const headers = await getFirebaseAuthHeaders();
      await fetch('/api/admin/revalidate-content', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
    } catch {
      // Revalidation is best-effort; admin save/delete should still complete.
    }
  };

  const handleCopyProductLink = async (product: Product) => {
    const link = getProductPublicLink(product);
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Product link copied');
    } catch {
      toast.error('Could not copy link. Please copy manually.');
      window.prompt('Copy this product link:', link);
    }
  };

  const handleShareProductLink = async (product: Product) => {
    const link = getProductPublicLink(product);

    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out this World of Stone material: ${product.name}`,
          url: link,
        });
        toast.success('Share sheet opened');
        return;
      } catch (error) {
        // User cancelled share; do not trigger copy fallback.
        if (error instanceof DOMException && error.name === 'AbortError') return;
        toast.error('Could not open share sheet on this device.');
        return;
      }
    }

    toast.info('Sharing is not supported on this device/browser. Use the copy link button instead.');
  };

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        header: 'Product Name',
        cell: ({ row }) => (
          <div className='flex items-center gap-3'>
            {row.original.images?.[0] && (
              <div className='w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-admin-border-subtle'>
                <Image src={row.original.images[0]} alt='' width={36} height={36} className='object-cover w-full h-full' />
              </div>
            )}
            <span className='font-semibold text-admin-text-primary'>{row.original.name}</span>
          </div>
        ),
      },
      {
        id: 'materialType',
        accessorKey: 'materialType',
        header: 'Material',
        cell: ({ row }) => <span className='text-admin-text-secondary text-sm capitalize'>{row.original.materialType.replace('_', ' ')}</span>,
      },
      {
        id: 'price',
        accessorKey: 'pricePerSqFt',
        header: 'Price',
        cell: ({ row }) => {
          const price = row.original.pricePerSqFt || row.original.pricePerSheet || row.original.price;
          return <span className='font-medium text-admin-text-primary'>{price ? `TTD ${price.toFixed(2)}` : '—'}</span>;
        },
      },
      {
        id: 'availability',
        accessorKey: 'availability',
        header: 'Stock',
        cell: ({ row }) => (
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
              row.original.availability === 'in_stock'
                ? 'bg-admin-accent-success/10 text-admin-accent-success'
                : row.original.availability === 'limited'
                  ? 'bg-yellow-500/10 text-yellow-400'
                  : 'bg-admin-accent-danger/10 text-admin-accent-danger'
            }`}
          >
            {row.original.availability.replace('_', ' ')}
          </span>
        ),
      },
      {
        id: 'visibility',
        accessorKey: 'visibility',
        header: 'Visibility',
        cell: ({ row }) => (
          <span className={`text-xs font-medium capitalize ${row.original.visibility === 'public' ? 'text-admin-accent-success' : 'text-admin-text-muted'}`}>{row.original.visibility}</span>
        ),
      },
      {
        id: 'views',
        accessorFn: (row) => row.viewCount ?? 0,
        header: 'Views',
        cell: ({ row }) => <span className='text-sm font-medium text-admin-text-primary'>{(row.original.viewCount ?? 0).toLocaleString()}</span>,
      },
      {
        id: 'clicks',
        accessorFn: (row) => row.inquiryCount ?? 0,
        header: 'Clicks',
        cell: ({ row }) => <span className='text-sm font-medium text-admin-text-primary'>{(row.original.inquiryCount ?? 0).toLocaleString()}</span>,
      },
      {
        id: 'shares',
        accessorFn: (row) => row.shareCount ?? 0,
        header: 'Shares',
        cell: ({ row }) => <span className='text-sm font-medium text-admin-text-primary'>{(row.original.shareCount ?? 0).toLocaleString()}</span>,
      },
      {
        id: 'engagement',
        accessorFn: (row) => (row.viewCount ?? 0) + (row.inquiryCount ?? 0) + (row.shareCount ?? 0),
        header: 'Total Engagement',
        cell: ({ row }) => {
          const total = (row.original.viewCount ?? 0) + (row.original.inquiryCount ?? 0) + (row.original.shareCount ?? 0);
          return <span className='text-sm font-semibold text-admin-accent-primary'>{total.toLocaleString()}</span>;
        },
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex items-center gap-1'>
            <button
              onClick={(e) => {
                e.stopPropagation();
                openEdit(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Edit product'
            >
              <HiPencil size={15} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCopyProductLink(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Copy product link'
            >
              <HiLink size={15} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleShareProductLink(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Share product link'
            >
              <HiShare size={15} className='text-admin-text-muted hover:text-admin-accent-info' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDeleteTarget(row.original.id);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Delete product'
            >
              <HiTrash size={15} className='text-admin-text-muted hover:text-admin-accent-danger' />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const openEdit = (product: Product) => {
    setForm({
      name: product.name,
      description: product.description,
      materialType: product.materialType,
      colorTags: product.colorTags || [],
      colorInput: '',
      pricePerSqFt: product.pricePerSqFt?.toString() || '',
      pricePerSheet: product.pricePerSheet?.toString() || '',
      sheetLength: product.dimensions?.length?.toString() || '',
      sheetWidth: product.dimensions?.width?.toString() || '',
      sheetThickness: product.dimensions?.thickness?.toString() || '',
      categories: product.categories || [],
      visibility: product.visibility,
      availability: product.availability,
      featured: product.featured,
      finish: product.finish || 'polished',
      origin: product.origin || '',
      maintenanceNotes: product.maintenanceNotes || '',
      characteristics: product.characteristics || { ...emptyCharacteristics },
      images: (product.images || []).map((url) => ({ url })),
    });
    setEditingId(product.id);
    setFormOpen(true);
  };

  const openNew = () => {
    setForm(emptyForm());
    setEditingId(null);
    setFormOpen(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox' && name === 'categories') {
      setForm((prev) => {
        const cats = prev.categories;
        return {
          ...prev,
          categories: (e.target as HTMLInputElement).checked ? [...cats, value] : cats.filter((c) => c !== value),
        };
      });
    } else if (type === 'checkbox' && name.startsWith('char_')) {
      const charKey = name.replace('char_', '') as keyof MaterialCharacteristics;
      setForm((prev) => ({
        ...prev,
        characteristics: { ...prev.characteristics, [charKey]: (e.target as HTMLInputElement).checked },
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
      }));
    }
  };

  const addColorTag = () => {
    const tag = form.colorInput.trim();
    if (tag && !form.colorTags.includes(tag)) {
      setForm((prev) => ({ ...prev, colorTags: [...prev.colorTags, tag], colorInput: '' }));
    }
  };

  const removeColorTag = (color: string) => {
    setForm((prev) => ({ ...prev, colorTags: prev.colorTags.filter((c) => c !== color) }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const finalImages = await commitImages(form.images);

      const data: any = {
        name: form.name,
        description: form.description,
        materialType: form.materialType,
        colorTags: form.colorTags,
        color: form.colorTags[0] || '',
        categories: form.categories,
        visibility: form.visibility,
        availability: form.availability,
        featured: form.featured,
        finish: form.finish,
        characteristics: form.characteristics,
        images: finalImages,
      };

      if (form.pricePerSqFt) data.pricePerSqFt = parseFloat(form.pricePerSqFt);
      if (form.pricePerSheet) data.pricePerSheet = parseFloat(form.pricePerSheet);
      if (form.sheetLength || form.sheetWidth || form.sheetThickness) {
        data.dimensions = {
          ...(form.sheetLength ? { length: parseFloat(form.sheetLength) } : {}),
          ...(form.sheetWidth ? { width: parseFloat(form.sheetWidth) } : {}),
          ...(form.sheetThickness ? { thickness: parseFloat(form.sheetThickness) } : {}),
        };
      }
      if (form.origin) data.origin = form.origin;
      if (form.maintenanceNotes) data.maintenanceNotes = form.maintenanceNotes;

      if (editingId) {
        await updateProduct(editingId, data);
        toast.success('Product updated');
        const existing = products.find((p) => p.id === editingId);
        const productPath = `/product/${existing?.slug || editingId}`;
        await triggerContentRevalidation({ entity: 'products', productPath });
      } else {
        const createdId = await createProduct(data);
        toast.success('Product created');
        await triggerContentRevalidation({ entity: 'products', productPath: `/product/${createdId}` });
      }

      invalidateCache(CACHE_KEYS.PRODUCTS);
      setFormOpen(false);
      await loadProducts(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget);
      toast.success('Product deleted');
      await triggerContentRevalidation({ entity: 'products' });
      invalidateCache(CACHE_KEYS.PRODUCTS);
      await loadProducts(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete product');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Products</h1>
          <p className='text-admin-text-secondary text-sm'>Manage stone products and materials.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Product
        </button>
      </div>

      {loading ? (
        <AdminTableSkeleton columns={10} />
      ) : (
        <AdminDataTable
          columns={columns}
          data={products}
          searchColumn='name'
          searchPlaceholder='Search by product name, material or category…'
          pageSize={15}
          emptyState={
            <div className='flex flex-col items-center gap-3 py-4'>
              <p className='text-admin-text-muted text-sm'>No products found.</p>
              <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                Create your first product →
              </button>
            </div>
          }
        />
      )}

      {/* ── Product form modal (Radix Dialog — Esc + outside click to close) ── */}
      <ProductFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open && !saving) setFormOpen(false);
        }}
        form={form}
        setForm={setForm}
        editingId={editingId}
        saving={saving}
        onSave={handleSave}
        onAddColorTag={addColorTag}
        onRemoveColorTag={removeColorTag}
        handleChange={handleChange}
      />

      {/* ── Delete confirmation (Radix AlertDialog) ── */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title='Delete product?'
        description='This action cannot be undone. The product will be permanently removed from the catalog.'
        confirmLabel={deleting ? 'Deleting…' : 'Delete product'}
        onConfirm={confirmDelete}
        variant='danger'
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Product form dialog
───────────────────────────────────────────────────────── */

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: ReturnType<typeof emptyForm>;
  setForm: React.Dispatch<React.SetStateAction<ReturnType<typeof emptyForm>>>;
  editingId: string | null;
  saving: boolean;
  onSave: (e: React.FormEvent) => void;
  onAddColorTag: () => void;
  onRemoveColorTag: (color: string) => void;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
}

function ProductFormDialog({ open, onOpenChange, form, setForm, editingId, saving, onSave, onAddColorTag, onRemoveColorTag, handleChange }: ProductFormDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200' />
        <Dialog.Content
          className='fixed left-1/2 top-1/2 z-50 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 max-h-[90vh] flex flex-col rounded-2xl border border-admin-border-subtle bg-admin-surface text-admin-text-primary shadow-2xl overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] duration-200'
          aria-describedby={undefined}
        >
          {/* Header */}
          <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 shrink-0'>
            <div>
              <Dialog.Title className='text-base font-semibold text-admin-text-primary'>{editingId ? 'Edit Product' : 'New Product'}</Dialog.Title>
              <p className='text-xs text-admin-text-muted mt-0.5'>{editingId ? 'Update the product details below.' : 'Fill in the details to add a new product to the catalog.'}</p>
            </div>
            <Dialog.Close asChild>
              <button className='p-2 hover:bg-admin-surface rounded-xl transition-colors text-admin-text-muted hover:text-admin-text-primary' aria-label='Close'>
                <HiX size={17} />
              </button>
            </Dialog.Close>
          </div>

          {/* Scrollable form */}
          <form onSubmit={onSave} className='flex-1 overflow-y-auto px-6 py-6 space-y-7'>
            {/* 1 — Images */}
            <section>
              <SectionHeading step={1} title='Product Images' subtitle='Upload up to 3 photos. Hover an image to set it as cover, replace, or remove it. Images are uploaded when you save.' />
              <ImageManager images={form.images} onChange={(imgs) => setForm((prev) => ({ ...prev, images: imgs }))} maxImages={3} />
            </section>

            <Divider />

            {/* 2 — Basic Info */}
            <section className='space-y-4'>
              <SectionHeading step={2} title='Basic Information' />
              <div>
                <label className='admin-label'>Product Name *</label>
                <input type='text' name='name' value={form.name} onChange={handleChange} required className='admin-input' placeholder='e.g., Calacatta Gold Marble' />
              </div>
              <div>
                <label className='admin-label'>Description</label>
                <textarea
                  name='description'
                  value={form.description}
                  onChange={handleChange}
                  rows={5}
                  className='admin-input resize-y min-h-[8.5rem] text-base md:text-sm leading-relaxed'
                  placeholder='Describe the appearance, texture, and ideal use cases…'
                />
              </div>
            </section>

            <Divider />

            {/* 3 — Material Details */}
            <section className='space-y-4'>
              <SectionHeading step={3} title='Material Details' />

              <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
                <div>
                  <label className='admin-label'>Material Type *</label>
                  <select name='materialType' value={form.materialType} onChange={handleChange} required className='admin-input'>
                    <option value='granite'>Granite</option>
                    <option value='marble'>Marble</option>
                    <option value='quartz'>Quartz</option>
                    <option value='quartzite'>Quartzite</option>
                    <option value='limestone'>Limestone</option>
                    <option value='travertine'>Travertine</option>
                    <option value='sandstone'>Sandstone</option>
                    <option value='slate'>Slate</option>
                    <option value='onyx'>Onyx</option>
                    <option value='coral_stone'>Coral Stone</option>
                    <option value='flagstone'>Flagstone</option>
                    <option value='other'>Other</option>
                  </select>
                </div>
                <div>
                  <label className='admin-label'>Finish</label>
                  <select name='finish' value={form.finish} onChange={handleChange} className='admin-input'>
                    {PRODUCT_FINISHES.map((f) => (
                      <option key={f} value={f}>
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='admin-label'>Origin</label>
                  <input type='text' name='origin' value={form.origin} onChange={handleChange} className='admin-input' placeholder='Country / region' />
                </div>
              </div>

              {/* Colors */}
              <div>
                <label className='admin-label'>Available Colors</label>
                <div className='flex gap-2'>
                  <input
                    type='text'
                    name='colorInput'
                    value={form.colorInput}
                    onChange={handleChange}
                    className='admin-input flex-1'
                    placeholder='e.g., Black, Cream, Galaxy Blue'
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onAddColorTag())}
                  />
                  <button
                    type='button'
                    onClick={onAddColorTag}
                    className='px-4 py-2 bg-admin-surface-2 hover:bg-admin-surface border border-admin-border-subtle text-admin-text-secondary hover:text-admin-text-primary rounded-lg text-xs font-medium transition-colors'
                  >
                    Add
                  </button>
                </div>
                {form.colorTags.length > 0 && (
                  <div className='flex flex-wrap gap-1.5 mt-2.5'>
                    {form.colorTags.map((color) => (
                      <span
                        key={color}
                        className='inline-flex items-center gap-1.5 bg-admin-accent-primary/10 border border-admin-accent-primary/30 text-admin-accent-primary px-2.5 py-1 rounded-full text-xs font-medium'
                      >
                        {color}
                        <button type='button' onClick={() => onRemoveColorTag(color)} className='hover:text-red-400 transition-colors' aria-label={`Remove ${color}`}>
                          <HiX size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Characteristics */}
              <div>
                <label className='admin-label'>Stone Characteristics</label>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-2'>
                  {[
                    { key: 'veining', label: 'Veining' },
                    { key: 'speckled', label: 'Speckled' },
                    { key: 'fossils', label: 'Fossils' },
                    { key: 'layered', label: 'Layered / Banded' },
                    { key: 'glassParticles', label: 'Glass Particles' },
                    { key: 'crystalFilled', label: 'Crystal Formations' },
                    { key: 'variegated', label: 'Multi-Color Variations' },
                    { key: 'translucent', label: 'Translucent' },
                    { key: 'metallic', label: 'Metallic Veins / Flecks' },
                    { key: 'porous', label: 'Porous / Textured' },
                  ].map(({ key, label }) => {
                    const checked = (form.characteristics as any)[key] as boolean;
                    return (
                      <button
                        key={key}
                        type='button'
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            characteristics: { ...prev.characteristics, [key]: !checked },
                          }))
                        }
                        className='flex items-center gap-2 text-left group'
                      >
                        <span
                          className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                            checked ? 'bg-admin-accent-primary border-admin-accent-primary' : 'border-admin-border-subtle group-hover:border-admin-accent-primary/50'
                          }`}
                        >
                          {checked && <HiCheck size={11} className='text-white' />}
                        </span>
                        <span className='text-xs text-admin-text-secondary group-hover:text-admin-text-primary transition-colors'>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <Divider />

            {/* 4 — Pricing */}
            <section className='space-y-4'>
              <SectionHeading step={4} title='Pricing' subtitle='Set one or both pricing modes — they appear on the product page.' />
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div>
                  <label className='admin-label'>Price Per Sq Ft (TTD)</label>
                  <input type='number' name='pricePerSqFt' value={form.pricePerSqFt} onChange={handleChange} className='admin-input' step='0.01' placeholder='e.g., 150.00' />
                </div>
                <div>
                  <label className='admin-label'>Price Per Sheet (TTD)</label>
                  <input type='number' name='pricePerSheet' value={form.pricePerSheet} onChange={handleChange} className='admin-input' step='0.01' placeholder='e.g., 2500.00' />
                </div>
              </div>
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
                <div>
                  <label className='admin-label'>Sheet Length (inches)</label>
                  <input type='number' name='sheetLength' value={form.sheetLength} onChange={handleChange} className='admin-input' step='0.01' placeholder='e.g., 126' />
                </div>
                <div>
                  <label className='admin-label'>Sheet Width (inches)</label>
                  <input type='number' name='sheetWidth' value={form.sheetWidth} onChange={handleChange} className='admin-input' step='0.01' placeholder='e.g., 63' />
                </div>
                <div>
                  <label className='admin-label'>Sheet Thickness (inches)</label>
                  <input type='number' name='sheetThickness' value={form.sheetThickness} onChange={handleChange} className='admin-input' step='0.01' placeholder='e.g., 0.79' />
                </div>
              </div>
            </section>

            <Divider />

            {/* 5 — Categories */}
            <section className='space-y-3'>
              <SectionHeading step={5} title='Categories' />
              <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5'>
                {PRODUCT_CATEGORIES.map((cat) => {
                  const checked = form.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type='button'
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          categories: checked ? prev.categories.filter((c) => c !== cat) : [...prev.categories, cat],
                        }))
                      }
                      className='flex items-center gap-2 text-left group'
                    >
                      <span
                        className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                          checked ? 'bg-admin-accent-primary border-admin-accent-primary' : 'border-admin-border-subtle group-hover:border-admin-accent-primary/50'
                        }`}
                      >
                        {checked && <HiCheck size={11} className='text-white' />}
                      </span>
                      <span className='text-xs text-admin-text-secondary group-hover:text-admin-text-primary transition-colors capitalize'>{cat.replace(/-/g, ' ')}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <Divider />

            {/* 6 — Status */}
            <section className='space-y-4'>
              <SectionHeading step={6} title='Status & Visibility' />
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div>
                  <label className='admin-label'>Visibility</label>
                  <select name='visibility' value={form.visibility} onChange={handleChange} className='admin-input'>
                    <option value='public'>Public (Live)</option>
                    <option value='draft'>Draft</option>
                    <option value='hidden'>Hidden</option>
                    <option value='coming-soon'>Coming Soon</option>
                    <option value='out-of-stock'>Out of Stock</option>
                  </select>
                </div>
                <div>
                  <label className='admin-label'>Availability</label>
                  <select name='availability' value={form.availability} onChange={handleChange} className='admin-input'>
                    <option value='in_stock'>In Stock</option>
                    <option value='limited'>Limited Stock</option>
                    <option value='out_of_stock'>Out of Stock</option>
                    <option value='by_order'>By Order</option>
                  </select>
                </div>
              </div>
              <button type='button' onClick={() => setForm((prev) => ({ ...prev, featured: !prev.featured }))} className='flex items-center gap-3 text-left group w-fit'>
                <span
                  className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                    form.featured ? 'bg-admin-accent-primary border-admin-accent-primary' : 'border-admin-border-subtle group-hover:border-admin-accent-primary/50'
                  }`}
                >
                  {form.featured && <HiCheck size={11} className='text-white' />}
                </span>
                <div>
                  <span className='text-sm font-medium text-admin-text-primary'>Featured Product</span>
                  <p className='text-xs text-admin-text-muted'>Displayed in the featured section on the homepage</p>
                </div>
              </button>
            </section>

            <Divider />

            {/* 7 — Maintenance */}
            <section className='space-y-3'>
              <SectionHeading step={7} title='Care & Maintenance' subtitle='Optional notes shown to customers on the product page.' />
              <textarea
                name='maintenanceNotes'
                value={form.maintenanceNotes}
                onChange={handleChange}
                rows={4}
                className='admin-input resize-y min-h-[8rem] text-base md:text-sm leading-relaxed'
                placeholder='e.g., "Requires sealing annually. Avoid acidic cleaners."'
              />
            </section>

            {/* Footer */}
            <div className='flex items-center justify-end gap-3 pt-4 border-t border-admin-border-subtle'>
              <Dialog.Close asChild>
                <button
                  type='button'
                  disabled={saving}
                  className='px-4 py-2.5 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors disabled:opacity-50 rounded-xl hover:bg-admin-surface-2'
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type='submit'
                disabled={saving}
                className='flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-admin-accent-primary text-white rounded-xl hover:bg-admin-accent-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed min-w-32 justify-center'
              >
                {saving ? (
                  <>
                    <span className='w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin' />
                    Saving…
                  </>
                ) : editingId ? (
                  'Save Changes'
                ) : (
                  'Create Product'
                )}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ── Shared UI helpers ── */

function SectionHeading({ step, title, subtitle }: { step: number; title: string; subtitle?: string }) {
  return (
    <div className='flex items-start gap-3 mb-4'>
      <span className='w-6 h-6 shrink-0 rounded-full bg-admin-accent-primary/15 text-admin-accent-primary text-xs font-bold flex items-center justify-center mt-0.5'>{step}</span>
      <div>
        <h3 className='text-sm font-semibold text-admin-text-primary'>{title}</h3>
        {subtitle && <p className='text-xs text-admin-text-muted mt-0.5'>{subtitle}</p>}
      </div>
    </div>
  );
}

function Divider() {
  return <hr className='border-admin-border-subtle' />;
}
