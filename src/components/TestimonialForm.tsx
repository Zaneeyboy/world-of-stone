'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { createTestimonial, checkTestimonialRateLimit } from '@/lib/firestore';
import { toast } from 'sonner';
import { HiCheckCircle, HiExclamationCircle, HiPhotograph, HiStar, HiX } from 'react-icons/hi';
import { motion } from 'framer-motion';

const TESTIMONIAL_RATE_LIMIT = {
  maxSubmissions: 2,
  windowMs: 1000 * 60 * 60 * 24,
};

const RATE_LIMIT_LOCAL_STORAGE_KEY = 'wos_testimonial_submissions';
const ACCOUNT_HASH = process.env.NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_HASH ?? '';

function buildDeliveryUrl(imageId: string): string {
  return `https://imagedelivery.net/${ACCOUNT_HASH}/${imageId}/public`;
}

export default function TestimonialForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const linkedProjectId = searchParams.get('projectId') ?? undefined;
  const linkedJobId = searchParams.get('jobId') ?? undefined;
  const projectTitle = searchParams.get('projectTitle') ?? undefined;
  const invitationToken = searchParams.get('token') ?? undefined;

  const [form, setForm] = useState({
    clientName: '',
    clientEmail: '',
    clientCompany: '',
    testimonialText: '',
    rating: 5,
    source: 'website' as const,
  });

  const [loading, setLoading] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [proofImages, setProofImages] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const buildIdentity = () => {
    const normalizedEmail = form.clientEmail.trim().toLowerCase();
    if (normalizedEmail) return normalizedEmail;
    return form.clientName.trim().toLowerCase();
  };

  const updateLocalRateLimit = (identity: string) => {
    const now = Date.now();
    const windowStart = now - TESTIMONIAL_RATE_LIMIT.windowMs;
    const raw = localStorage.getItem(RATE_LIMIT_LOCAL_STORAGE_KEY);

    const parsed: Record<string, number[]> = raw ? JSON.parse(raw) : {};
    const existing = parsed[identity] ?? [];
    const withinWindow = existing.filter((stamp) => stamp >= windowStart);
    parsed[identity] = [...withinWindow, now];

    localStorage.setItem(RATE_LIMIT_LOCAL_STORAGE_KEY, JSON.stringify(parsed));
  };

  const checkLocalRateLimit = (identity: string) => {
    const now = Date.now();
    const windowStart = now - TESTIMONIAL_RATE_LIMIT.windowMs;
    const raw = localStorage.getItem(RATE_LIMIT_LOCAL_STORAGE_KEY);
    const parsed: Record<string, number[]> = raw ? JSON.parse(raw) : {};
    const submissions = (parsed[identity] ?? []).filter((stamp) => stamp >= windowStart);

    return submissions.length < TESTIMONIAL_RATE_LIMIT.maxSubmissions;
  };

  const uploadProofImages = async (files: File[]) => {
    if (!ACCOUNT_HASH) {
      toast.error('Image uploads are temporarily unavailable.');
      return;
    }

    const allowed = files.slice(0, Math.max(0, 3 - proofImages.length));
    if (allowed.length === 0) {
      toast.error('You can upload up to 3 images.');
      return;
    }

    setUploadingImages(true);
    try {
      const uploaded: string[] = [];
      for (const file of allowed) {
        const initRes = await fetch('/api/testimonial-upload', { method: 'POST' });
        if (!initRes.ok) {
          throw new Error('Failed to initialize upload');
        }

        const { uploadURL, id } = (await initRes.json()) as { uploadURL: string; id: string };
        const formData = new FormData();
        formData.append('file', file);

        const uploadRes = await fetch(uploadURL, {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error('Failed to upload image');
        }

        uploaded.push(buildDeliveryUrl(id));
      }

      setProofImages((prev) => [...prev, ...uploaded].slice(0, 3));
      toast.success(`${uploaded.length} image(s) uploaded.`);
    } catch (error) {
      console.error(error);
      toast.error('Some images failed to upload. Please try again.');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!form.clientName.trim()) {
      toast.error('Please enter your name');
      return;
    }
    if (!form.clientEmail.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.clientEmail.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (!form.testimonialText.trim()) {
      toast.error('Please enter your testimonial');
      return;
    }

    const identity = buildIdentity();
    if (!identity) {
      toast.error('Unable to validate testimonial submission at this time');
      return;
    }

    if (!checkLocalRateLimit(identity)) {
      toast.error('You have reached the testimonial submission limit. Please try again tomorrow.');
      return;
    }

    setLoading(true);
    try {
      try {
        const rateLimit = await checkTestimonialRateLimit(identity, TESTIMONIAL_RATE_LIMIT.maxSubmissions, TESTIMONIAL_RATE_LIMIT.windowMs);
        if (!rateLimit.allowed) {
          const retryHours = Math.max(1, Math.ceil(rateLimit.retryAfterMs / (1000 * 60 * 60)));
          toast.error(`You have reached the testimonial submission limit. Please try again in about ${retryHours} hour(s).`);
          return;
        }
      } catch (rateLimitError) {
        const code = (rateLimitError as { code?: string })?.code;
        if (code !== 'permission-denied') {
          console.warn('Rate limit check skipped due to permissions/configuration:', rateLimitError);
        }
      }

      await createTestimonial({
        clientName: form.clientName,
        clientEmail: form.clientEmail.trim(),
        clientCompany: form.clientCompany || undefined,
        testimonialText: form.testimonialText,
        rating: form.rating,
        proofImages: proofImages.length > 0 ? proofImages : undefined,
        linkedProjectId,
        linkedJobId,
        projectTitle,
        invitationToken,
        source: form.source,
        status: 'pending', // Needs admin approval
      });

      updateLocalRateLimit(identity);

      toast.success('Testimonial submitted! Thank you. Our team will review and approve it shortly.');
      setForm({
        clientName: '',
        clientEmail: '',
        clientCompany: '',
        testimonialText: '',
        rating: 5,
        source: 'website',
      });
      setProofImages([]);
      setTimeout(() => {
        router.push('/');
      }, 1000);
    } catch (error) {
      console.error(error);
      const message =
        (error as { code?: string })?.code === 'permission-denied'
          ? 'Submission failed due to permissions. Please contact support or try again later.'
          : 'Failed to submit testimonial. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className='space-y-6'>
      {/* Header */}
      <div className='mb-8'>
        <h2 className='text-3xl font-bold text-foreground mb-2'>Share Your Experience</h2>
        <p className='text-foreground-muted'>We'd love to hear about your experience with World of Stone</p>
      </div>

      {(linkedProjectId || linkedJobId) && (
        <div className='rounded-lg border border-gold/40 bg-gold/10 px-4 py-3'>
          <p className='text-sm font-semibold text-foreground'>Project-linked testimonial</p>
          <p className='text-xs text-foreground-muted mt-1'>{projectTitle ? `Project: ${projectTitle}` : 'Your testimonial will be linked to a specific project/job.'}</p>
        </div>
      )}

      {/* Name */}
      <div>
        <label htmlFor='clientName' className='block text-sm font-semibold text-foreground mb-2'>
          Your Name *
        </label>
        <input
          type='text'
          id='clientName'
          name='clientName'
          value={form.clientName}
          onChange={handleChange}
          placeholder='John Doe'
          className='w-full px-4 py-3 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-gold'
          disabled={loading}
        />
      </div>

      <div>
        <label htmlFor='clientEmail' className='block text-sm font-semibold text-foreground mb-2'>
          Email Address *
        </label>
        <input
          type='email'
          id='clientEmail'
          name='clientEmail'
          value={form.clientEmail}
          onChange={handleChange}
          placeholder='you@example.com'
          className='w-full px-4 py-3 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-gold'
          disabled={loading}
        />
      </div>

      {/* Company */}
      <div>
        <label htmlFor='clientCompany' className='block text-sm font-semibold text-foreground mb-2'>
          Company (Optional)
        </label>
        <input
          type='text'
          id='clientCompany'
          name='clientCompany'
          value={form.clientCompany}
          onChange={handleChange}
          placeholder='Your Company Name'
          className='w-full px-4 py-3 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-gold'
          disabled={loading}
        />
      </div>

      {/* Rating */}
      <div>
        <label className='block text-sm font-semibold text-foreground mb-2'>Rating *</label>
        <div className='rounded-lg border border-border bg-surface p-4'>
          <div className='flex items-center gap-2'>
            {Array.from({ length: 5 }).map((_, idx) => {
              const value = idx + 1;
              const active = (hoverRating ?? form.rating) >= value;
              return (
                <motion.button
                  key={value}
                  type='button'
                  whileHover={{ scale: 1.14, rotate: -6 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 18 }}
                  onMouseEnter={() => setHoverRating(value)}
                  onMouseLeave={() => setHoverRating(null)}
                  onFocus={() => setHoverRating(value)}
                  onBlur={() => setHoverRating(null)}
                  onClick={() => setForm((prev) => ({ ...prev, rating: value }))}
                  disabled={loading}
                  aria-label={`Rate ${value} out of 5`}
                  className={`rounded-md p-1.5 transition-colors ${active ? 'text-gold' : 'text-foreground-muted/45 hover:text-gold/70'}`}
                >
                  <HiStar size={30} className={active ? 'drop-shadow-[0_0_10px_rgba(199,105,31,0.35)]' : ''} />
                </motion.button>
              );
            })}
          </div>
          <p className='mt-2 text-sm text-foreground-muted'>{form.rating === 5 ? 'Excellent' : form.rating === 4 ? 'Very Good' : form.rating === 3 ? 'Good' : form.rating === 2 ? 'Fair' : 'Poor'}</p>
        </div>
      </div>

      {/* Testimonial Text */}
      <div>
        <label htmlFor='testimonialText' className='block text-sm font-semibold text-foreground mb-2'>
          Your Testimonial *
        </label>
        <textarea
          id='testimonialText'
          name='testimonialText'
          value={form.testimonialText}
          onChange={handleChange}
          placeholder='Tell us about your experience with our stone materials and services...'
          rows={5}
          className='w-full px-4 py-3 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-gold resize-none'
          disabled={loading}
        />
        <p className='text-xs text-foreground-muted mt-1'>{form.testimonialText.length}/500 characters</p>
      </div>

      {/* Optional proof images */}
      <div>
        <label className='block text-sm font-semibold text-foreground mb-2'>Proof Images (Optional, up to 3)</label>
        <div className='rounded-lg border border-border bg-surface p-4 space-y-3'>
          {proofImages.length > 0 && (
            <div className='grid grid-cols-3 gap-2'>
              {proofImages.map((url, idx) => (
                <div key={`${url}-${idx}`} className='relative aspect-square rounded-md overflow-hidden border border-border'>
                  <Image src={url} alt={`Proof image ${idx + 1}`} fill sizes='120px' className='object-cover' />
                  <button
                    type='button'
                    onClick={() => setProofImages((prev) => prev.filter((_, i) => i !== idx))}
                    className='absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white inline-flex items-center justify-center'
                    aria-label='Remove image'
                  >
                    <HiX size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <label className='inline-flex items-center gap-2 px-4 py-2 rounded-md border border-border text-sm text-foreground-muted hover:text-foreground hover:border-gold cursor-pointer transition-colors'>
            <HiPhotograph size={16} />
            {uploadingImages ? 'Uploading...' : 'Upload images'}
            <input
              type='file'
              accept='image/*'
              multiple
              className='hidden'
              disabled={uploadingImages || loading || proofImages.length >= 3}
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length > 0) {
                  void uploadProofImages(files);
                }
                e.currentTarget.value = '';
              }}
            />
          </label>
          <p className='text-xs text-foreground-muted'>Share completed-work photos to strengthen your testimonial visuals.</p>
        </div>
      </div>

      {/* Info Box */}
      <div className='bg-surface border border-border rounded-lg p-4 flex gap-3'>
        <HiExclamationCircle className='text-gold shrink-0 mt-0.5' size={20} />
        <p className='text-sm text-foreground-muted'>Your testimonial will be reviewed by our team before being displayed on our website. This typically takes 1-2 business days.</p>
      </div>

      {/* Submit Button */}
      <button
        type='submit'
        disabled={loading || uploadingImages}
        className='w-full bg-gold hover:bg-gold-light disabled:opacity-50 text-surface font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2'
      >
        {loading ? (
          <>
            <div className='w-4 h-4 border-2 border-surface border-t-transparent rounded-full animate-spin' />
            Submitting...
          </>
        ) : (
          <>
            <HiCheckCircle size={20} />
            Submit Testimonial
          </>
        )}
      </button>
    </form>
  );
}
