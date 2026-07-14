'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import { ColumnDef } from '@tanstack/react-table';
import { HiCalendar, HiChevronDown, HiDotsVertical, HiEye, HiPencil, HiPhotograph, HiPlus, HiTrash, HiX } from 'react-icons/hi';
import { MdPublish } from 'react-icons/md';
import Link from 'next/link';
import AdminShell from '@/components/admin/AdminShell';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import BlogContentComposer from '@/components/admin/BlogContentComposer';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { parseBlogContent } from '@/lib/blogContent';
import type { BlogCategory, BlogPost, BlogPostStatus } from '@/types';
import { createBlogPost, deleteBlogPost, getAllBlogPostsAdmin, updateBlogPost, generateSlug, isBlogPostPubliclyVisible } from '@/lib/firestore';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import { auth } from '@/lib/firebase';

const categories: BlogCategory[] = ['design-tips', 'material-guide', 'project-showcase', 'maintenance', 'trends', 'company-news', 'other'];
const statuses: BlogPostStatus[] = ['draft', 'published', 'scheduled', 'archived'];
const ACCOUNT_HASH = process.env.NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_HASH ?? '';
const TITLE_MIN = 45;
const TITLE_MAX = 65;
const META_MIN = 120;
const META_MAX = 160;
const SOCIAL_TITLE_MIN = 45;
const SOCIAL_TITLE_MAX = 70;
const SOCIAL_DESC_MIN = 120;
const SOCIAL_DESC_MAX = 200;

type FormState = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: BlogCategory;
  status: BlogPostStatus;
  scheduledFor: string;
  featured: boolean;
  featuredImage: string;
  featuredImageAlt: string;
  socialImage: string;
  socialImageAlt: string;
  socialTitle: string;
  socialDescription: string;
  metaDescription: string;
  tags: string;
  keywords: string;
  authorName: string;
};

const emptyDraft: FormState = {
  title: '',
  slug: '',
  excerpt: '',
  body: '',
  category: 'other',
  status: 'draft',
  scheduledFor: '',
  featured: false,
  featuredImage: '',
  featuredImageAlt: '',
  socialImage: '',
  socialImageAlt: '',
  socialTitle: '',
  socialDescription: '',
  metaDescription: '',
  tags: '',
  keywords: '',
  authorName: 'World of Stone',
};

async function uploadSingleFile(file: File): Promise<string> {
  const headers = await getFirebaseAuthHeaders();
  const res = await fetch('/api/upload', { method: 'POST', headers });
  if (!res.ok) throw new Error('Failed to get upload URL');

  const { uploadURL, id } = (await res.json()) as { uploadURL: string; id: string };
  const body = new FormData();
  body.append('file', file);

  const up = await fetch(uploadURL, { method: 'POST', body });
  if (!up.ok) throw new Error('Cloudflare upload failed');

  return `https://imagedelivery.net/${ACCOUNT_HASH}/${id}/public`;
}

async function triggerBlogRevalidation(): Promise<void> {
  try {
    const headers = await getFirebaseAuthHeaders();
    await fetch('/api/admin/blog/revalidate', {
      method: 'POST',
      headers,
    });
  } catch {
    // Revalidation is best-effort. Publishing should still succeed if this fails.
  }
}

function formatStatus(post: BlogPost): string {
  if (post.status === 'scheduled') {
    if (isBlogPostPubliclyVisible(post)) return 'scheduled (live)';
    return 'scheduled';
  }
  return post.status;
}

export default function AdminBlogPage() {
  const [rows, setRows] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [quickActionId, setQuickActionId] = useState<string | null>(null);
  const [actionMenuFor, setActionMenuFor] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const actionButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [actionMenuCoords, setActionMenuCoords] = useState<{ top: number; right: number } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyDraft);
  const [uploadingField, setUploadingField] = useState<null | 'featuredImage' | 'socialImage'>(null);
  const [previewCollapsed, setPreviewCollapsed] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [publishTarget, setPublishTarget] = useState<BlogPost | null>(null);

  const blocks = useMemo(() => parseBlogContent(form.body), [form.body]);
  const previewTitle = form.socialTitle.trim() || form.title.trim() || 'Post title preview';
  const previewDescription = form.socialDescription.trim() || form.metaDescription.trim() || form.excerpt.trim() || 'Description preview';
  const previewImage = form.socialImage.trim() || form.featuredImage.trim();
  const previewImageAlt = form.socialImageAlt.trim() || form.featuredImageAlt.trim() || previewTitle;

  const readinessChecks = useMemo(() => {
    const hasTitle = Boolean(form.title.trim());
    const hasExcerpt = Boolean(form.excerpt.trim());
    const hasBody = blocks.length > 0;
    const hasShareImage = Boolean(form.socialImage.trim() || form.featuredImage.trim());
    const hasShareAlt = form.socialImage.trim() ? Boolean(form.socialImageAlt.trim()) : Boolean(form.featuredImageAlt.trim());
    const bodyImagesHaveAlt = !blocks.some((block) => block.type === 'image' && (block.url ?? '').trim() && !(block.alt ?? '').trim());
    const hasAuthor = Boolean(form.authorName.trim());

    return [
      { label: 'Title', pass: hasTitle },
      { label: 'Excerpt', pass: hasExcerpt },
      { label: 'Content blocks', pass: hasBody },
      { label: 'Share image (optional)', pass: true, note: hasShareImage ? 'configured' : 'default fallback will be used' },
      { label: 'Share image alt text (optional)', pass: !hasShareImage || hasShareAlt },
      { label: 'In-body image alt text', pass: bodyImagesHaveAlt },
      { label: 'Author', pass: hasAuthor },
    ];
  }, [form.title, form.excerpt, form.socialImage, form.featuredImage, form.socialImageAlt, form.featuredImageAlt, form.authorName, blocks]);

  const readinessScore = useMemo(() => {
    const passed = readinessChecks.filter((check) => check.pass).length;
    return Math.round((passed / readinessChecks.length) * 100);
  }, [readinessChecks]);

  const scoreTone =
    readinessScore >= 85 ? 'text-emerald-600 border-emerald-300 bg-emerald-50' : readinessScore >= 60 ? 'text-amber-600 border-amber-300 bg-amber-50' : 'text-red-600 border-red-300 bg-red-50';

  const publishLocked = form.status === 'published' && readinessScore < 100;

  const toneForLength = (length: number, min: number, max: number) => {
    if (length === 0) return 'text-admin-text-muted';
    if (length < min || length > max) return 'text-red-600';
    return 'text-emerald-600';
  };

  const loadData = async (retryAfterRefresh = true) => {
    setLoading(true);
    try {
      const posts = await getAllBlogPostsAdmin();
      setRows(posts);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'permission-denied' && retryAfterRefresh && auth?.currentUser) {
        try {
          await auth.currentUser.getIdToken(true);
          await loadData(false);
          return;
        } catch {
          // ignore secondary failure; fallback toast below
        }
      }

      if (code === 'permission-denied') {
        toast.error('Insufficient permissions to read blog posts. Ensure this account is in admins/{uid} or has admin custom claim.');
      } else {
        toast.error('Failed to load blog posts');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!actionMenuFor) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const activeButton = actionButtonRefs.current[actionMenuFor];
      const clickedMenu = actionMenuRef.current?.contains(target) ?? false;
      const clickedButton = activeButton?.contains(target) ?? false;
      if (!clickedMenu && !clickedButton) setActionMenuFor(null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActionMenuFor(null);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [actionMenuFor]);

  useEffect(() => {
    if (!actionMenuFor) return;

    const updateMenuPosition = () => {
      const button = actionButtonRefs.current[actionMenuFor];
      if (!button) return;
      const rect = button.getBoundingClientRect();
      setActionMenuCoords({
        top: rect.bottom + 6,
        right: window.innerWidth - rect.right,
      });
    };

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [actionMenuFor]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyDraft);
    setPreviewCollapsed(true);
    setDialogOpen(true);
  };

  const openEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      body: post.body,
      category: post.category,
      status: post.status,
      scheduledFor: post.scheduledFor ? new Date(post.scheduledFor).toISOString().slice(0, 16) : '',
      featured: post.featured,
      featuredImage: post.featuredImage,
      featuredImageAlt: post.featuredImageAlt,
      socialImage: post.socialImage || '',
      socialImageAlt: post.socialImageAlt || '',
      socialTitle: post.socialTitle || '',
      socialDescription: post.socialDescription || '',
      metaDescription: post.metaDescription,
      tags: post.tags.join(', '),
      keywords: post.keywords.join(', '),
      authorName: post.authorName,
    });
    setPreviewCollapsed(true);
    setDialogOpen(true);
  };

  const setField = (name: keyof FormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [name]: value as never }));
  };

  const setScheduledPart = (part: 'date' | 'time', value: string) => {
    const currentDate = form.scheduledFor ? form.scheduledFor.slice(0, 10) : '';
    const currentTime = form.scheduledFor ? form.scheduledFor.slice(11, 16) : '';

    const nextDate = part === 'date' ? value : currentDate;
    const nextTime = part === 'time' ? value : currentTime;

    if (!nextDate && !nextTime) {
      setField('scheduledFor', '');
      return;
    }

    setField('scheduledFor', `${nextDate || currentDate}T${nextTime || '09:00'}`);
  };

  const uploadFieldImage = async (field: 'featuredImage' | 'socialImage', file: File) => {
    try {
      setUploadingField(field);
      const url = await uploadSingleFile(file);
      setForm((prev) => ({ ...prev, [field]: url }));
      toast.success(field === 'socialImage' ? 'Social image uploaded' : 'Featured image uploaded');
    } catch {
      toast.error('Image upload failed');
    } finally {
      setUploadingField(null);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim()) return toast.error('Title is required');
    if (!form.excerpt.trim()) return toast.error('Excerpt is required');
    if (!form.body.trim()) return toast.error('Please add content blocks before saving.');

    if (form.status === 'scheduled' && !form.scheduledFor) {
      return toast.error('Please set a scheduled publish date and time.');
    }

    if (publishLocked) {
      return toast.error('Published posts require all readiness checks to pass.');
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      slug: generateSlug(form.slug.trim() || form.title.trim()),
      excerpt: form.excerpt.trim(),
      body: form.body.trim(),
      category: form.category,
      status: form.status,
      featured: form.featured,
      featuredImage: form.featuredImage.trim(),
      featuredImageAlt: form.featuredImageAlt.trim(),
      socialImage: form.socialImage.trim(),
      socialImageAlt: form.socialImageAlt.trim(),
      socialTitle: form.socialTitle.trim(),
      socialDescription: form.socialDescription.trim(),
      metaDescription: (form.metaDescription.trim() || form.excerpt.trim()).slice(0, 160),
      tags: form.tags
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      keywords: form.keywords
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      authorName: form.authorName.trim() || 'World of Stone',
      scheduledFor: form.status === 'scheduled' && form.scheduledFor ? new Date(form.scheduledFor).getTime() : undefined,
    };

    try {
      let writeCompleted = false;

      for (let attempt = 0; attempt < 2 && !writeCompleted; attempt += 1) {
        try {
          if (editingId) {
            await updateBlogPost(editingId, payload);
            toast.success('Blog post updated');
          } else {
            await createBlogPost(payload);
            toast.success('Blog post created');
          }

          if (payload.status === 'published') {
            await triggerBlogRevalidation();
          }

          writeCompleted = true;
        } catch (error) {
          const code = (error as { code?: string }).code;
          const canRetry = code === 'permission-denied' && attempt === 0 && auth?.currentUser;

          if (canRetry) {
            await auth?.currentUser?.getIdToken(true);
            continue;
          }

          throw error;
        }
      }

      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyDraft);
      await loadData();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'permission-denied') {
        try {
          const headers = await getFirebaseAuthHeaders(true);
          const diagRes = await fetch('/api/admin/auth-diagnostics', { method: 'GET', headers });
          if (diagRes.ok) {
            const diag = (await diagRes.json()) as {
              uid: string;
              hasAdminClaim: boolean;
              hasAdminDoc: boolean;
              isAdmin: boolean;
              tokenProjectId: string | null;
              clientProjectId: string | null;
              adminProjectId: string | null;
            };

            if (!diag.isAdmin) {
              toast.error(`Admin access missing for UID ${diag.uid}. Add admins/${diag.uid} or set admin custom claim.`);
            } else {
              const mismatch =
                Boolean(diag.tokenProjectId && diag.clientProjectId && diag.tokenProjectId !== diag.clientProjectId) ||
                Boolean(diag.tokenProjectId && diag.adminProjectId && diag.tokenProjectId !== diag.adminProjectId);

              if (mismatch) {
                toast.error(
                  `Project mismatch detected (token:${diag.tokenProjectId ?? 'n/a'}, client:${diag.clientProjectId ?? 'n/a'}, admin:${diag.adminProjectId ?? 'n/a'}). Align Firebase env vars and deploy firestore.rules to ${diag.tokenProjectId ?? 'the token project'}.`,
                );
              } else {
                toast.error(
                  `Token is admin in project ${diag.tokenProjectId ?? 'unknown'}, but write denied. Deploy firestore.rules to this exact project (firebase deploy --only firestore:rules --project ${diag.tokenProjectId ?? '<projectId>'}).`,
                );
              }
            }
            return;
          }
        } catch {
          // Fall through to baseline message.
        }

        toast.error('Missing or insufficient permissions to save blog posts. Ensure this account is in admins/{uid} or has the admin custom claim.');
        return;
      }

      const message = error instanceof Error ? error.message : 'Failed to save blog post';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const runQuickAction = async (post: BlogPost, action: 'publish-now' | 'unpublish' | 'archive' | 'share') => {
    try {
      setQuickActionId(post.id);

      if (action === 'publish-now') {
        await updateBlogPost(post.id, { status: 'published', scheduledFor: null as unknown as number });
        await triggerBlogRevalidation();
        toast.success('Post published now');
      }

      if (action === 'unpublish') {
        await updateBlogPost(post.id, { status: 'draft' });
        toast.success('Post moved to draft');
      }

      if (action === 'archive') {
        await deleteBlogPost(post.id);
        toast.success('Post archived');
      }

      if (action === 'share') {
        const url = `${window.location.origin}/blog/${post.slug}`;
        await navigator.clipboard.writeText(url);
        toast.success('Blog link copied');
      }

      await loadData();
    } catch {
      toast.error('Action failed');
    } finally {
      setQuickActionId(null);
    }
  };

  const columns = useMemo<ColumnDef<BlogPost>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => {
          const title = row.original.title || '';
          const short = title.length > 52 ? `${title.slice(0, 52)}...` : title;
          return (
            <span className='font-medium text-admin-text-primary' title={title}>
              {short}
            </span>
          );
        },
      },
      {
        accessorKey: 'category',
        header: 'Category',
      },
      {
        accessorKey: 'viewCount',
        header: 'Views',
      },
      {
        id: 'clickCount',
        header: 'Clicks',
        accessorFn: (row) => row.clickCount ?? 0,
        cell: ({ row }) => <span className='text-admin-text-secondary'>{row.original.clickCount ?? 0}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <span className='px-2 py-1 rounded-full border border-admin-border text-xs text-admin-text-secondary'>{formatStatus(row.original)}</span>,
      },
      {
        id: 'updatedAt',
        header: 'Updated',
        accessorFn: (row) => row.updatedAt,
        cell: ({ row }) => <span className='text-admin-text-secondary'>{new Date(row.original.updatedAt).toLocaleDateString()}</span>,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const post = row.original;
          const busy = quickActionId === post.id;
          const blogPath = `/blog/${post.slug}`;
          const isOpen = actionMenuFor === post.id;

          return (
            <div className='relative inline-block text-left'>
              <button
                type='button'
                ref={(el) => {
                  actionButtonRefs.current[post.id] = el;
                }}
                onClick={() => {
                  setActionMenuFor((prev) => {
                    const next = prev === post.id ? null : post.id;
                    if (next) {
                      const btn = actionButtonRefs.current[post.id];
                      if (btn) {
                        const rect = btn.getBoundingClientRect();
                        setActionMenuCoords({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
                      }
                    }
                    return next;
                  });
                }}
                className='px-2.5 py-1.5 rounded border border-admin-border text-xs text-admin-text-secondary hover:text-admin-text-primary inline-flex items-center gap-1'
                aria-haspopup='menu'
                aria-expanded={isOpen}
                aria-controls={`blog-actions-menu-${post.id}`}
              >
                <HiDotsVertical size={12} /> Actions <HiChevronDown size={12} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen &&
                actionMenuCoords &&
                createPortal(
                  <div
                    ref={actionMenuRef}
                    id={`blog-actions-menu-${post.id}`}
                    role='menu'
                    className='fixed z-90 w-40 rounded-lg border border-admin-border bg-admin-surface shadow-lg p-1'
                    style={{ top: actionMenuCoords.top, right: actionMenuCoords.right }}
                  >
                    <button
                      type='button'
                      onClick={() => {
                        setActionMenuFor(null);
                        openEdit(post);
                      }}
                      role='menuitem'
                      className='w-full text-left px-2.5 py-2 rounded text-xs text-admin-text-secondary hover:bg-admin-surface-2 inline-flex items-center gap-1'
                    >
                      <HiPencil size={12} /> Edit
                    </button>

                    {post.status !== 'published' ? (
                      <button
                        type='button'
                        disabled={busy}
                        onClick={() => {
                          setActionMenuFor(null);
                          setPublishTarget(post);
                        }}
                        role='menuitem'
                        className='w-full text-left px-2.5 py-2 rounded text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 inline-flex items-center gap-1'
                      >
                        <MdPublish size={12} /> Publish
                      </button>
                    ) : (
                      <button
                        type='button'
                        disabled={busy}
                        onClick={() => {
                          setActionMenuFor(null);
                          runQuickAction(post, 'unpublish');
                        }}
                        role='menuitem'
                        className='w-full text-left px-2.5 py-2 rounded text-xs text-amber-700 hover:bg-amber-50 disabled:opacity-60'
                      >
                        Unpublish
                      </button>
                    )}

                    <Link
                      href={blogPath}
                      target='_blank'
                      onClick={() => setActionMenuFor(null)}
                      role='menuitem'
                      className='w-full text-left px-2.5 py-2 rounded text-xs text-admin-text-secondary hover:bg-admin-surface-2 inline-flex items-center gap-1'
                    >
                      <HiEye size={12} /> View
                    </Link>

                    <button
                      type='button'
                      disabled={busy}
                      onClick={() => {
                        setActionMenuFor(null);
                        runQuickAction(post, 'share');
                      }}
                      role='menuitem'
                      className='w-full text-left px-2.5 py-2 rounded text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-60'
                    >
                      Share
                    </button>

                    <button
                      type='button'
                      onClick={() => {
                        setActionMenuFor(null);
                        setDeleteTarget(post);
                      }}
                      role='menuitem'
                      className='w-full text-left px-2.5 py-2 rounded text-xs text-red-600 hover:bg-red-50 inline-flex items-center gap-1'
                    >
                      <HiTrash size={12} /> Delete
                    </button>
                  </div>,
                  document.body,
                )}
            </div>
          );
        },
      },
    ],
    [quickActionId, actionMenuFor],
  );

  return (
    <AdminShell title='Blog'>
      <div className='max-w-7xl mx-auto space-y-6'>
        <section className='rounded-xl border border-admin-border bg-admin-surface p-5'>
          <div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
            <div>
              <h2 className='font-display text-2xl text-admin-text-primary'>Blog Posts</h2>
              <p className='text-sm text-admin-text-secondary mt-1'>Manage publishing, performance and post quality from one table view.</p>
            </div>

            <button onClick={openCreate} className='inline-flex items-center gap-2 rounded-lg bg-admin-accent-primary text-white px-4 py-2 text-sm font-semibold hover:bg-admin-accent-primary/90'>
              <HiPlus size={16} /> Create Blog Post
            </button>
          </div>

          {loading ? (
            <AdminTableSkeleton rows={8} />
          ) : (
            <AdminDataTable
              columns={columns}
              data={rows}
              searchPlaceholder='Search posts by title, category, status, or keywords'
              pageSize={12}
              emptyState={<span className='text-admin-text-muted text-sm'>No blog posts yet. Create your first post to get started.</span>}
            />
          )}
        </section>
      </div>

      <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm' />
          <Dialog.Content className='fixed left-1/2 top-1/2 z-50 w-[96vw] md:w-[94vw] md:max-w-5xl lg:max-w-6xl max-h-[92vh] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-admin-border-subtle bg-admin-surface shadow-2xl overflow-hidden animate-modal-panel'>
            <div className='flex items-center justify-between px-4 md:px-6 py-4 border-b border-admin-border-subtle'>
              <div>
                <Dialog.Title className='text-xl font-semibold text-admin-text-primary'>{editingId ? 'Edit Blog Post' : 'Create Blog Post'}</Dialog.Title>
                <p className='text-xs text-admin-text-secondary mt-1'>Build rich, useful posts with strong SEO and social preview quality.</p>
              </div>

              <div className='flex items-center gap-2'>
                <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${scoreTone}`}>Readiness {readinessScore}%</span>
                <Dialog.Close asChild>
                  <button type='button' className='p-2 rounded-lg hover:bg-admin-surface-2'>
                    <HiX size={18} className='text-admin-text-secondary' />
                  </button>
                </Dialog.Close>
              </div>
            </div>

            <div className='overflow-y-auto p-4 md:p-6 max-h-[calc(92vh-76px)]'>
              <form onSubmit={save} className='grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4'>
                <label className='text-sm text-admin-text-secondary'>
                  Title
                  <input
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                    required
                  />
                  <p className={`mt-1 text-xs ${toneForLength(form.title.trim().length, TITLE_MIN, TITLE_MAX)}`}>
                    {form.title.trim().length} chars (target {TITLE_MIN}-{TITLE_MAX})
                  </p>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Slug
                  <input
                    value={form.slug}
                    onChange={(e) => setField('slug', e.target.value)}
                    placeholder='auto-from-title-if-empty'
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Category
                  <div className='relative mt-1 group'>
                    <select
                      value={form.category}
                      onChange={(e) => setField('category', e.target.value)}
                      className='admin-modal-control admin-focus-ring w-full appearance-none border border-admin-border bg-admin-bg rounded-lg px-3 py-2.5 pr-9 text-admin-text-primary shadow-sm hover:bg-admin-surface-hover hover:border-admin-accent-primary/40 focus:outline-none focus:ring-2 focus:ring-admin-accent-primary/30 focus:border-admin-accent-primary'
                    >
                      {categories.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <HiChevronDown
                      size={16}
                      className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-admin-accent-primary transition-transform duration-200 group-focus-within:rotate-180'
                    />
                  </div>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Status
                  <div className='relative mt-1 group'>
                    <select
                      value={form.status}
                      onChange={(e) => setField('status', e.target.value)}
                      className='admin-modal-control admin-focus-ring w-full appearance-none border border-admin-border bg-admin-bg rounded-lg px-3 py-2.5 pr-9 text-admin-text-primary shadow-sm hover:bg-admin-surface-hover hover:border-admin-accent-primary/40 focus:outline-none focus:ring-2 focus:ring-admin-accent-primary/30 focus:border-admin-accent-primary'
                    >
                      {statuses.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <HiChevronDown
                      size={16}
                      className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-admin-accent-primary transition-transform duration-200 group-focus-within:rotate-180'
                    />
                  </div>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Scheduled Publish Date
                  <div
                    className={`admin-modal-control mt-1 rounded-lg border p-2.5 shadow-sm ${form.status === 'scheduled' ? 'border-admin-accent-primary/40 bg-admin-accent-primary-light/25' : 'border-admin-border bg-admin-bg'}`}
                  >
                    <div className='flex items-center justify-between gap-2 mb-2'>
                      <div className='flex items-center gap-2 text-xs text-admin-text-secondary'>
                        <HiCalendar size={14} />
                        Choose publish date and time
                      </div>
                      {form.status !== 'scheduled' && (
                        <button
                          type='button'
                          onClick={() => setField('status', 'scheduled')}
                          className='admin-modal-control text-[11px] px-2.5 py-1 rounded-md border border-admin-accent-primary/40 text-admin-accent-primary bg-white hover:bg-admin-accent-primary-light'
                        >
                          Enable
                        </button>
                      )}
                    </div>
                    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 transition-all duration-300 ${form.status === 'scheduled' ? 'opacity-100 translate-y-0' : 'opacity-65'}`}>
                      <input
                        type='date'
                        value={form.scheduledFor ? form.scheduledFor.slice(0, 10) : ''}
                        onChange={(e) => setScheduledPart('date', e.target.value)}
                        className='admin-modal-control admin-focus-ring w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-admin-text-primary focus:outline-none focus:ring-2 focus:ring-admin-accent-primary/30 disabled:text-admin-text-secondary disabled:cursor-not-allowed disabled:bg-admin-surface-2'
                        disabled={form.status !== 'scheduled'}
                      />
                      <input
                        type='time'
                        value={form.scheduledFor ? form.scheduledFor.slice(11, 16) : ''}
                        onChange={(e) => setScheduledPart('time', e.target.value)}
                        className='admin-modal-control admin-focus-ring w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-admin-text-primary focus:outline-none focus:ring-2 focus:ring-admin-accent-primary/30 disabled:text-admin-text-secondary disabled:cursor-not-allowed disabled:bg-admin-surface-2'
                        disabled={form.status !== 'scheduled'}
                      />
                    </div>
                  </div>
                  <p className='mt-1 text-xs text-admin-text-secondary'>{form.status === 'scheduled' ? 'Required for scheduled posts.' : 'Enable by changing status to scheduled.'}</p>
                </label>

                <label className='text-sm text-admin-text-secondary md:col-span-2'>
                  Excerpt
                  <textarea
                    value={form.excerpt}
                    onChange={(e) => setField('excerpt', e.target.value)}
                    rows={3}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                    required
                  />
                  <p className={`mt-1 text-xs ${toneForLength(form.excerpt.trim().length, META_MIN, META_MAX)}`}>
                    {form.excerpt.trim().length} chars (recommended {META_MIN}-{META_MAX})
                  </p>
                </label>

                <label className='text-sm text-admin-text-secondary md:col-span-2'>
                  Content Blocks
                  <div className='mt-1 rounded-xl border border-admin-border bg-admin-surface-2/70 p-3 md:p-4 animate-fade-up'>
                    <div className='mb-3'>
                      <p className='text-xs font-semibold uppercase tracking-[0.12em] text-admin-text-secondary'>Composer</p>
                      <p className='text-xs text-admin-text-secondary mt-1'>Use drag and drop to reorder blocks. On mobile, use the move buttons inside each block.</p>
                    </div>
                    <BlogContentComposer value={form.body} onChange={(next) => setField('body', next)} />
                  </div>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Featured Image URL
                  <input
                    value={form.featuredImage}
                    onChange={(e) => setField('featuredImage', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                  <label className='mt-2 inline-flex items-center gap-2 text-xs px-2.5 py-1.5 rounded border border-admin-border cursor-pointer text-admin-text-secondary hover:text-admin-text-primary'>
                    <HiPhotograph size={14} />
                    {uploadingField === 'featuredImage' ? 'Uploading...' : 'Upload Featured Image'}
                    <input
                      type='file'
                      accept='image/*'
                      className='hidden'
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadFieldImage('featuredImage', file);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Featured Image Alt
                  <input
                    value={form.featuredImageAlt}
                    onChange={(e) => setField('featuredImageAlt', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Social Share Image URL (OG)
                  <input
                    value={form.socialImage}
                    onChange={(e) => setField('socialImage', e.target.value)}
                    placeholder='1200x630 recommended'
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                  <label className='mt-2 inline-flex items-center gap-2 text-xs px-2.5 py-1.5 rounded border border-admin-border cursor-pointer text-admin-text-secondary hover:text-admin-text-primary'>
                    <HiPhotograph size={14} />
                    {uploadingField === 'socialImage' ? 'Uploading...' : 'Upload Social Image'}
                    <input
                      type='file'
                      accept='image/*'
                      className='hidden'
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadFieldImage('socialImage', file);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Social Image Alt
                  <input
                    value={form.socialImageAlt}
                    onChange={(e) => setField('socialImageAlt', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Social Title (optional override)
                  <input
                    value={form.socialTitle}
                    onChange={(e) => setField('socialTitle', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                  <p className={`mt-1 text-xs ${toneForLength(form.socialTitle.trim().length, SOCIAL_TITLE_MIN, SOCIAL_TITLE_MAX)}`}>
                    {form.socialTitle.trim().length} chars (target {SOCIAL_TITLE_MIN}-{SOCIAL_TITLE_MAX})
                  </p>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Social Description (optional override)
                  <input
                    value={form.socialDescription}
                    onChange={(e) => setField('socialDescription', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                  <p className={`mt-1 text-xs ${toneForLength(form.socialDescription.trim().length, SOCIAL_DESC_MIN, SOCIAL_DESC_MAX)}`}>
                    {form.socialDescription.trim().length} chars (target {SOCIAL_DESC_MIN}-{SOCIAL_DESC_MAX})
                  </p>
                </label>

                <div className='md:col-span-2 rounded-xl border border-admin-border bg-admin-bg p-4 space-y-4'>
                  <button
                    type='button'
                    onClick={() => setPreviewCollapsed((prev) => !prev)}
                    className='admin-modal-control w-full flex items-center justify-between rounded-lg border border-admin-border bg-admin-surface px-3 py-2.5 text-left hover:bg-admin-surface-hover'
                  >
                    <div>
                      <p className='text-xs font-semibold uppercase tracking-[0.16em] text-admin-text-secondary'>Share Preview</p>
                      <p className='text-xs text-admin-text-secondary mt-1'>Open Graph and Twitter previews use social image and overrides first, then featured image/title/description fallbacks.</p>
                    </div>
                    <HiChevronDown size={18} className={`text-admin-accent-primary transition-transform duration-300 ${previewCollapsed ? '' : 'rotate-180'}`} />
                  </button>

                  <div className={`admin-preview-collapse overflow-hidden ${previewCollapsed ? 'max-h-0 opacity-0' : 'max-h-300 opacity-100'}`}>
                    <div className='pt-1 grid grid-cols-1 xl:grid-cols-2 gap-4'>
                      <div className='rounded-lg border border-admin-border-subtle bg-admin-surface overflow-hidden'>
                        <div className='aspect-[1.91/1] bg-admin-bg overflow-hidden'>
                          {previewImage ? (
                            <img src={previewImage} alt={previewImageAlt} className='w-full h-full object-cover' />
                          ) : (
                            <div className='w-full h-full bg-linear-to-br from-admin-bg to-admin-surface-2' />
                          )}
                        </div>
                        <div className='p-3 space-y-1.5'>
                          <p className='text-[11px] uppercase tracking-[0.12em] text-admin-text-secondary'>Open Graph</p>
                          <p className='text-sm font-semibold text-admin-text-primary leading-snug'>{previewTitle}</p>
                          <p className='text-xs text-admin-text-secondary leading-relaxed line-clamp-2'>{previewDescription}</p>
                        </div>
                      </div>

                      <div className='rounded-lg border border-admin-border-subtle bg-admin-surface overflow-hidden'>
                        <div className='aspect-video bg-admin-bg overflow-hidden'>
                          {previewImage ? (
                            <img src={previewImage} alt={previewImageAlt} className='w-full h-full object-cover' />
                          ) : (
                            <div className='w-full h-full bg-linear-to-br from-admin-bg to-admin-surface-2' />
                          )}
                        </div>
                        <div className='p-3 space-y-1.5'>
                          <p className='text-[11px] uppercase tracking-[0.12em] text-admin-text-secondary'>Twitter Card</p>
                          <p className='text-sm font-semibold text-admin-text-primary leading-snug'>{previewTitle}</p>
                          <p className='text-xs text-admin-text-secondary leading-relaxed line-clamp-2'>{previewDescription}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <label className='text-sm text-admin-text-secondary'>
                  Meta Description
                  <input
                    value={form.metaDescription}
                    onChange={(e) => setField('metaDescription', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                  <p className={`mt-1 text-xs ${toneForLength(form.metaDescription.trim().length, META_MIN, META_MAX)}`}>
                    {form.metaDescription.trim().length} chars (target {META_MIN}-{META_MAX})
                  </p>
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Author Name
                  <input
                    value={form.authorName}
                    onChange={(e) => setField('authorName', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Tags (comma-separated)
                  <input
                    value={form.tags}
                    onChange={(e) => setField('tags', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                </label>

                <label className='text-sm text-admin-text-secondary'>
                  Keywords (comma-separated)
                  <input
                    value={form.keywords}
                    onChange={(e) => setField('keywords', e.target.value)}
                    className='mt-1 w-full border border-admin-border bg-admin-bg rounded-lg px-3 py-2 text-admin-text-primary'
                  />
                </label>

                <label className='md:col-span-2 inline-flex items-center gap-2 text-sm text-admin-text-secondary'>
                  <input type='checkbox' checked={form.featured} onChange={(e) => setField('featured', e.target.checked)} />
                  Mark as Featured
                </label>

                <div className='md:col-span-2 rounded-xl border border-admin-border bg-admin-bg p-4'>
                  <p className='text-xs font-semibold uppercase tracking-[0.16em] text-admin-text-secondary mb-3'>Publish Readiness Checks</p>
                  <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2'>
                    {readinessChecks.map((check) => (
                      <div
                        key={check.label}
                        className={`text-xs rounded-lg border px-2.5 py-2 ${check.pass ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-red-300 bg-red-50 text-red-700'}`}
                      >
                        {check.pass ? 'PASS' : 'MISSING'} - {check.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div className='md:col-span-2 flex flex-col sm:flex-row sm:items-center gap-3'>
                  <button
                    type='submit'
                    disabled={saving || publishLocked}
                    className='px-5 py-2.5 rounded-lg bg-admin-accent-primary text-white text-sm font-semibold hover:bg-admin-accent-primary/90 disabled:opacity-60'
                    title={publishLocked ? 'Set status to draft/scheduled or satisfy all readiness checks to publish.' : undefined}
                  >
                    {saving ? 'Saving...' : editingId ? 'Update Post' : 'Create Post'}
                  </button>

                  <Dialog.Close asChild>
                    <button type='button' className='px-4 py-2 rounded-lg border border-admin-border text-sm text-admin-text-secondary hover:text-admin-text-primary'>
                      Cancel
                    </button>
                  </Dialog.Close>
                </div>
              </form>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title='Archive blog post?'
        description={deleteTarget ? `This will archive "${deleteTarget.title}" and remove it from active content views.` : 'Archive this post?'}
        confirmLabel='Archive'
        cancelLabel='Cancel'
        onConfirm={async () => {
          if (!deleteTarget) return;
          await runQuickAction(deleteTarget, 'archive');
          setDeleteTarget(null);
        }}
        variant='danger'
      />

      <ConfirmDialog
        open={!!publishTarget}
        onOpenChange={(open) => {
          if (!open) setPublishTarget(null);
        }}
        title='Publish this post now?'
        description={publishTarget ? `This will make "${publishTarget.title}" live immediately on the public blog.` : 'Publish this post now?'}
        confirmLabel='Publish Now'
        cancelLabel='Cancel'
        onConfirm={async () => {
          if (!publishTarget) return;
          await runQuickAction(publishTarget, 'publish-now');
          setPublishTarget(null);
        }}
        variant='warning'
      />
    </AdminShell>
  );
}
