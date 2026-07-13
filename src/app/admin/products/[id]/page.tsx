'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import AdminShell from '@/components/admin/AdminShell';
import { getProductById, updateProduct, generateSlug } from '@/lib/firestore';
import { extractCloudflareImageId, uploadStagedImages } from '@/lib/imageCleanup';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import type { Product, MaterialType, ProductFinish, MaterialCharacteristics } from '@/types';
import { HiArrowLeft, HiStar, HiX, HiChevronLeft, HiChevronRight, HiEye } from 'react-icons/hi';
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

const PRODUCT_FINISHES: ProductFinish[] = ['polished', 'honed', 'brushed', 'flamed', 'riven', 'other'];

const FINISH_LABELS: Record<ProductFinish, string> = {
  polished: 'Polished (High Gloss)',
  honed: 'Honed (Matte)',
  brushed: 'Brushed (Textured)',
  flamed: 'Flamed (Rough)',
  riven: 'Riven (Split Face)',
  other: 'Other',
};

const CHARACTERISTICS: { key: keyof MaterialCharacteristics; label: string; description: string }[] = [
  { key: 'veining', label: 'Veining', description: 'Visible veining patterns' },
  { key: 'speckled', label: 'Speckled', description: 'Colored splotches' },
  { key: 'glassParticles', label: 'Glass Particles', description: 'Glass-like inclusions' },
  { key: 'crystalFilled', label: 'Crystal Filled', description: 'Crystal formations' },
  { key: 'porous', label: 'Porous', description: 'Porous/textured surface' },
  { key: 'fossils', label: 'Fossils', description: 'Fossil inclusions' },
  { key: 'layered', label: 'Layered', description: 'Visible layers/banding' },
  { key: 'variegated', label: 'Variegated', description: 'Multiple color variations' },
  { key: 'translucent', label: 'Translucent', description: 'Light transmission' },
  { key: 'metallic', label: 'Metallic', description: 'Metallic veins or flecks' },
];

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [formData, setFormData] = useState<Partial<Product>>({});
  const [viewingImageIdx, setViewingImageIdx] = useState<number | null>(null);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        const data = await getProductById(productId);
        if (data) {
          setProduct(data);
          setFormData(data);
        }
      } catch (error) {
        console.error('Failed to load product:', error);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [productId]);

  const handleSave = async () => {
    if (!product) return;
    setSaving(true);
    try {
      // First, upload any staged images (data URLs) to Cloudflare
      let imagesToSave = formData.images || [];
      const stagedImages = imagesToSave.filter((img) => img.startsWith('data:'));

      if (stagedImages.length > 0) {
        console.log(`📤 Uploading ${stagedImages.length} staged images to Cloudflare...`);
        const committedUrls = await uploadStagedImages(imagesToSave);
        imagesToSave = committedUrls;
      }

      // Ensure slug is always set
      const dataWithSlug = {
        ...formData,
        images: imagesToSave,
        slug: formData.slug || generateSlug(formData.name || product.name || 'product'),
      };

      await updateProduct(productId, dataWithSlug);
      setSaveMessage('✅ Product saved successfully');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Save failed:', error);
      setSaveMessage('❌ Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleImageDelete = async (idx: number) => {
    // Remove image from form data
    const newImages = formData.images?.filter((_, i) => i !== idx) || [];
    setFormData({ ...formData, images: newImages });

    // If this was the cover image, reset cover index
    if (idx === (formData.coverImageIndex ?? 0)) {
      setFormData((prev) => ({ ...prev, images: newImages, coverImageIndex: 0 }));
    }

    // Only try to delete from Cloudflare if it's a committed image (not a data URL)
    const oldImage = formData.images?.[idx];
    if (oldImage && !oldImage.startsWith('data:')) {
      const imageId = extractCloudflareImageId(oldImage);
      if (imageId) {
        // Fire and forget - don't block UI
        getFirebaseAuthHeaders()
          .then((headers) => fetch(`/api/upload?id=${encodeURIComponent(imageId)}`, { method: 'DELETE', headers }))
          .catch((err) => console.error('Image delete from CF failed:', err));
      }
    }
  };

  if (loading) {
    return (
      <AdminShell title='Loading...'>
        <div className='animate-pulse space-y-4'>
          <div className='h-10 bg-admin-border rounded'></div>
          <div className='h-40 bg-admin-border rounded'></div>
        </div>
      </AdminShell>
    );
  }

  if (!product) {
    return (
      <AdminShell title='Product Not Found'>
        <div className='admin-card bg-admin-danger/10 border border-admin-danger/20'>
          <p className='text-admin-danger'>This product could not be found.</p>
          <Link href='/admin/products' className='admin-link mt-4 inline-block'>
            ← Back to Products
          </Link>
        </div>
      </AdminShell>
    );
  }

  const coverImageIndex = formData.coverImageIndex ?? 0;
  const coverImage = formData.images?.[coverImageIndex];

  return (
    <AdminShell title={product.name}>
      <div className='space-y-8'>
        {/* Header with Save Button */}
        <div className='flex items-center justify-between gap-4 px-4 md:px-6'>
          <Link href='/admin/products' className='flex items-center gap-2 text-admin-accent-primary hover:text-admin-accent-hover font-semibold transition'>
            <HiArrowLeft size={18} />
            Back
          </Link>
          <div className='flex gap-3 items-center ml-auto'>
            {saveMessage && <div className={`text-sm font-semibold ${saveMessage.includes('✅') ? 'text-green-600' : 'text-red-600'}`}>{saveMessage}</div>}
            <button
              onClick={handleSave}
              disabled={saving}
              className='px-4 py-2 bg-admin-accent-primary hover:bg-admin-accent-hover text-white rounded-lg font-semibold transition disabled:opacity-50 whitespace-nowrap'
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {/* Top Section: Images + Quick Info + Pricing */}
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-8 px-4 md:px-6'>
          {/* Images Section - Compact */}
          <div className='lg:col-span-1 bg-white rounded-lg border border-admin-border shadow-sm overflow-hidden'>
            <div className='border-b border-admin-border p-4'>
              <h3 className='text-lg font-bold text-admin-text-primary'>Images</h3>
              <p className='text-xs text-admin-text-secondary mt-1'>Max 3 images</p>
            </div>

            <div className='p-4 space-y-4'>
              {/* Image Uploader */}
              <div className='border-2 border-dashed border-admin-border rounded-lg p-4 hover:border-admin-accent-primary transition bg-admin-bg/50'>
                <ImageUploader value={formData.images || []} onChange={(images) => setFormData({ ...formData, images })} maxImages={3} showUploadedImages={false} stagingMode={true} />
              </div>

              {/* Inline Image Display with Star Buttons */}
              {formData.images && formData.images.length > 0 && (
                <div className='space-y-2'>
                  <p className='text-xs font-bold text-admin-text-secondary uppercase tracking-wide'>Uploaded Images</p>
                  <div className='flex flex-col gap-2'>
                    {formData.images.map((image, idx) => (
                      <div key={idx} className='flex gap-2 items-center group'>
                        <div
                          className='w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-admin-border cursor-pointer hover:ring-2 hover:ring-admin-accent-primary transition-all'
                          onClick={() => setViewingImageIdx(idx)}
                        >
                          <img src={image} alt={`Product ${idx + 1}`} className='w-full h-full object-cover' />
                        </div>
                        <div className='flex-1 min-w-0'>
                          <p className='text-xs text-admin-text-secondary truncate'>Image #{idx + 1}</p>
                        </div>
                        <button
                          onClick={() => setViewingImageIdx(idx)}
                          className='p-2 rounded-lg bg-admin-border text-admin-text-secondary hover:bg-admin-accent-primary hover:text-white transition-all flex-shrink-0'
                          title='View full image'
                        >
                          <HiEye size={16} />
                        </button>
                        <button
                          onClick={() => setFormData({ ...formData, coverImageIndex: idx })}
                          className={`p-2 rounded-lg transition-all flex-shrink-0 ${
                            idx === (formData.coverImageIndex ?? 0) ? 'bg-admin-accent-primary text-white' : 'bg-admin-border text-admin-text-secondary hover:bg-admin-accent-primary hover:text-white'
                          }`}
                          title={idx === (formData.coverImageIndex ?? 0) ? 'Cover image' : 'Click to set as cover'}
                        >
                          <HiStar size={16} />
                        </button>
                        <button
                          onClick={() => handleImageDelete(idx)}
                          className='p-2 rounded-lg bg-red-500/20 text-red-600 hover:bg-red-500/40 transition-all flex-shrink-0'
                          title='Delete image (will be removed from Cloudflare on save)'
                        >
                          <HiX size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className='text-xs text-admin-text-secondary mt-2'>👁 = View Full | ★ = Cover Image | ✕ = Delete & Clean up</p>
                </div>
              )}
            </div>
          </div>

          {/* Basic Info + Pricing */}
          <div className='lg:col-span-2 space-y-6'>
            {/* Basic Information - Compact */}
            <div className='bg-white rounded-lg border border-admin-border shadow-sm'>
              <div className='border-b border-admin-border p-4'>
                <h3 className='text-lg font-bold text-admin-text-primary'>Basic Information</h3>
              </div>

              <div className='p-4 space-y-4'>
                <div>
                  <label className='block text-sm font-bold text-admin-text-primary mb-2'>Product Name *</label>
                  <input
                    type='text'
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary'
                    placeholder='Product name'
                  />
                </div>

                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label className='block text-sm font-bold text-admin-text-primary mb-2'>Color</label>
                    <input
                      type='text'
                      value={formData.color || ''}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary'
                      placeholder='e.g., Midnight Black'
                    />
                  </div>
                  <div>
                    <label className='block text-sm font-bold text-admin-text-primary mb-2'>Material Type</label>
                    <select
                      value={formData.materialType || 'granite'}
                      onChange={(e) => setFormData({ ...formData, materialType: e.target.value as MaterialType })}
                      className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary bg-white cursor-pointer'
                    >
                      {MATERIAL_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {MATERIAL_LABELS[type]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className='block text-sm font-bold text-admin-text-primary mb-2'>Description</label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary resize-none'
                    placeholder='Describe the product...'
                  />
                </div>
              </div>
            </div>

            {/* Pricing - Prominent */}
            <div className='bg-gradient-to-br from-admin-accent-primary/5 to-transparent border-2 border-admin-accent-primary/20 rounded-lg p-4 shadow-sm'>
              <h3 className='text-lg font-bold text-admin-text-primary mb-4'>💰 Pricing</h3>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-bold text-admin-text-primary mb-2'>Per Sq Ft (TTD)</label>
                  <input
                    type='number'
                    value={formData.pricePerSqFt || ''}
                    onChange={(e) => setFormData({ ...formData, pricePerSqFt: e.target.value ? parseInt(e.target.value) : null })}
                    className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary bg-white'
                    placeholder='0'
                  />
                </div>
                <div>
                  <label className='block text-sm font-bold text-admin-text-primary mb-2'>Per Sheet (TTD)</label>
                  <input
                    type='number'
                    value={formData.pricePerSheet || ''}
                    onChange={(e) => setFormData({ ...formData, pricePerSheet: e.target.value ? parseInt(e.target.value) : null })}
                    className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary bg-white'
                    placeholder='0'
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Section: Visibility + Analytics */}
        <div className='grid grid-cols-1 md:grid-cols-2 gap-8 px-4 md:px-6'>
          {/* Visibility */}
          <div className='bg-white rounded-lg border border-admin-border shadow-sm'>
            <div className='border-b border-admin-border p-4'>
              <h3 className='text-lg font-bold text-admin-text-primary'>Visibility</h3>
            </div>

            <div className='p-4 space-y-3'>
              <label className='flex items-center gap-2 cursor-pointer group'>
                <input
                  type='checkbox'
                  checked={formData.featured || false}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  className='w-4 h-4 accent-admin-accent-primary cursor-pointer'
                />
                <span className='text-sm font-semibold text-admin-text-primary'>Featured</span>
              </label>
              <label className='flex items-center gap-2 cursor-pointer group'>
                <input
                  type='checkbox'
                  checked={formData.leadCaptureEnabled || false}
                  onChange={(e) => setFormData({ ...formData, leadCaptureEnabled: e.target.checked })}
                  className='w-4 h-4 accent-admin-accent-primary cursor-pointer'
                />
                <span className='text-sm font-semibold text-admin-text-primary'>Lead Capture</span>
              </label>
            </div>
          </div>

          {/* Analytics */}
          <div className='bg-white rounded-lg border border-admin-border shadow-sm'>
            <div className='border-b border-admin-border p-4'>
              <h3 className='text-lg font-bold text-admin-text-primary'>Analytics</h3>
            </div>

            <div className='p-4 space-y-2'>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-admin-text-secondary'>Views:</span>
                <span className='text-lg font-bold text-admin-text-primary'>{product.viewCount}</span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-admin-text-secondary'>Inquiries:</span>
                <span className='text-lg font-bold text-admin-text-primary'>{product.inquiryCount}</span>
              </div>
              <div className='pt-2 border-t border-admin-border text-xs text-admin-text-secondary'>{new Date(product.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
        </div>

        {/* Bottom Section: Characteristics + Specifications */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 px-4 md:px-6'>
          {/* Material Characteristics */}
          <div className='bg-white rounded-lg border border-admin-border shadow-sm'>
            <div className='border-b border-admin-border p-4'>
              <h3 className='text-lg font-bold text-admin-text-primary'>Characteristics</h3>
            </div>

            <div className='p-4'>
              <div className='grid grid-cols-2 gap-3'>
                {CHARACTERISTICS.map(({ key, label }) => (
                  <label key={key} className='flex items-center gap-2 cursor-pointer group'>
                    <input
                      type='checkbox'
                      checked={formData.characteristics?.[key] || false}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          characteristics: {
                            ...formData.characteristics,
                            [key]: e.target.checked,
                          },
                        })
                      }
                      className='w-4 h-4 cursor-pointer accent-admin-accent-primary'
                    />
                    <span className='text-sm font-semibold text-admin-text-primary group-hover:text-admin-accent-primary transition'>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className='bg-white rounded-lg border border-admin-border shadow-sm'>
            <div className='border-b border-admin-border p-4'>
              <h3 className='text-lg font-bold text-admin-text-primary'>Specifications</h3>
            </div>

            <div className='p-4 space-y-4'>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-bold text-admin-text-primary mb-2'>Finish</label>
                  <select
                    value={formData.finish || 'polished'}
                    onChange={(e) => setFormData({ ...formData, finish: e.target.value as ProductFinish })}
                    className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary bg-white cursor-pointer'
                  >
                    {PRODUCT_FINISHES.map((finish) => (
                      <option key={finish} value={finish}>
                        {FINISH_LABELS[finish]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className='block text-sm font-bold text-admin-text-primary mb-2'>Durability (1-10)</label>
                  <input
                    type='number'
                    min='1'
                    max='10'
                    value={formData.durabilityRating || ''}
                    onChange={(e) => setFormData({ ...formData, durabilityRating: e.target.value ? parseInt(e.target.value) : undefined })}
                    className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary'
                    placeholder='1-10'
                  />
                </div>
              </div>
              <div>
                <label className='block text-sm font-bold text-admin-text-primary mb-2'>Origin</label>
                <input
                  type='text'
                  value={formData.origin || ''}
                  onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                  className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary'
                  placeholder='e.g., Brazil'
                />
              </div>
              <div>
                <label className='block text-sm font-bold text-admin-text-primary mb-2'>Maintenance</label>
                <textarea
                  value={formData.maintenanceNotes || ''}
                  onChange={(e) => setFormData({ ...formData, maintenanceNotes: e.target.value })}
                  rows={3}
                  className='w-full px-3 py-2 border border-admin-border rounded-md focus:ring-2 focus:ring-admin-accent-primary focus:border-transparent outline-none transition text-sm text-admin-text-primary resize-none'
                  placeholder='Care instructions...'
                />
              </div>
            </div>
          </div>
        </div>

        {/* Image Viewer Modal */}
        {viewingImageIdx !== null && formData.images && formData.images.length > 0 && (
          <div className='fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4' onClick={() => setViewingImageIdx(null)}>
            <div className='bg-white rounded-lg max-w-2xl max-h-[85vh] flex flex-col shadow-2xl' onClick={(e) => e.stopPropagation()}>
              {/* Header */}
              <div className='border-b border-admin-border p-4 flex items-center justify-between'>
                <p className='text-sm font-semibold text-admin-text-primary'>
                  Image {viewingImageIdx + 1} of {formData.images.length}
                </p>
                <button onClick={() => setViewingImageIdx(null)} className='p-1 hover:bg-admin-border rounded-lg transition'>
                  <HiX size={20} className='text-admin-text-primary' />
                </button>
              </div>

              {/* Image */}
              <div className='flex-1 bg-admin-bg flex items-center justify-center min-h-96 overflow-hidden'>
                <img src={formData.images[viewingImageIdx]} alt={`Image ${viewingImageIdx + 1}`} className='max-w-full max-h-full object-contain' />
              </div>

              {/* Footer with Navigation */}
              <div className='border-t border-admin-border p-4 flex items-center justify-between gap-2'>
                <button
                  onClick={() => setViewingImageIdx((viewingImageIdx - 1 + formData.images!.length) % formData.images!.length)}
                  className='p-2 hover:bg-admin-border rounded-lg transition flex items-center gap-1'
                  title='Previous image'
                >
                  <HiChevronLeft size={18} className='text-admin-text-primary' />
                  <span className='text-sm text-admin-text-secondary'>Previous</span>
                </button>

                <div className='flex gap-1'>
                  {formData.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setViewingImageIdx(idx)}
                      className={`w-2 h-2 rounded-full transition ${idx === viewingImageIdx ? 'bg-admin-accent-primary' : 'bg-admin-border'}`}
                      title={`Go to image ${idx + 1}`}
                    />
                  ))}
                </div>

                <button
                  onClick={() => setViewingImageIdx((viewingImageIdx + 1) % formData.images!.length)}
                  className='p-2 hover:bg-admin-border rounded-lg transition flex items-center gap-1'
                  title='Next image'
                >
                  <span className='text-sm text-admin-text-secondary'>Next</span>
                  <HiChevronRight size={18} className='text-admin-text-primary' />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
