'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import AdminShell from '@/components/admin/AdminShell';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { createProject, getProducts, getProjects, updateProject, deleteProject, getJobs } from '@/lib/firestore';
import type { Job, MaterialType, Product, Project } from '@/types';
import { HiPencil, HiTrash, HiPlus, HiX, HiLink, HiShare } from 'react-icons/hi';
import { AdminTableSkeleton } from '@/components/admin/SkeletonCard';
import { getCache, setCache, invalidateCache, CACHE_KEYS } from '@/lib/adminCache';
import ImageUploader from '@/components/ImageUploader';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';

export default function AdminProjectsPage() {
  return (
    <AdminShell title='Projects'>
      <ProjectsContent />
    </AdminShell>
  );
}

function ProjectsContent() {
  const [projects, setProjects] = useState<Project[]>(() => getCache<Project[]>(CACHE_KEYS.PROJECTS) ?? []);
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.PROJECTS));
  const [formOpen, setFormOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [materialCatalog, setMaterialCatalog] = useState<Product[]>([]);
  const [jobsCatalog, setJobsCatalog] = useState<Job[]>([]);

  const [form, setForm] = useState<{
    title: string;
    description: string;
    category: Project['category'];
    location: string;
    images: string[];
    linkedMaterialIds: string[];
    linkedMaterialNames: string[];
    linkedJobIds: string[];
    linkedJobNumbers: string[];
    linkedJobStatuses: string[];
    linkedJobValueTTD: number;
    materialTypes: MaterialType[];
    materialUses: string[];
    colors: string[];
    featured: boolean;
  }>({
    title: '',
    description: '',
    category: 'kitchen',
    location: '',
    images: [] as string[],
    linkedMaterialIds: [],
    linkedMaterialNames: [],
    linkedJobIds: [],
    linkedJobNumbers: [],
    linkedJobStatuses: [],
    linkedJobValueTTD: 0,
    materialTypes: [],
    materialUses: [],
    colors: [],
    featured: false,
  });

  const loadProjects = async (force = false) => {
    if (!force) {
      const cached = getCache<Project[]>(CACHE_KEYS.PROJECTS);
      if (cached) {
        setProjects(cached);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    try {
      const data = await getProjects();
      const sorted = data.sort((a, b) => (b.completedAt || b.createdAt) - (a.completedAt || a.createdAt));
      setProjects(sorted);
      setCache(CACHE_KEYS.PROJECTS, sorted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
    Promise.all([getProducts(undefined, 'newest', 200), getJobs()])
      .then(([materials, jobs]) => {
        setMaterialCatalog(materials);
        setJobsCatalog(jobs);
      })
      .catch(() => {
        setMaterialCatalog([]);
        setJobsCatalog([]);
      });
  }, []);

  const triggerContentRevalidation = async (payload: { entity: 'projects'; projectId?: string }) => {
    try {
      const headers = await getFirebaseAuthHeaders();
      await fetch('/api/admin/revalidate-content', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
    } catch {
      // Best-effort; admin action should still succeed.
    }
  };

  const getTestimonialLink = (project: Project) => {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : 'https://worldofstone.co.za');
    return `${baseUrl}/testimonials?projectId=${project.id}&projectTitle=${encodeURIComponent(project.title)}`;
  };

  const handleCopyTestimonialLink = async (project: Project) => {
    const link = getTestimonialLink(project);

    try {
      await navigator.clipboard.writeText(link);
      toast.success('Testimonial link copied');
    } catch {
      toast.error('Could not copy link. Please copy manually.');
      window.prompt('Copy this testimonial link:', link);
    }
  };

  const getProjectLink = (project: Project) => {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : 'https://worldofstone.co.za');
    return `${baseUrl}/projects/${project.id}`;
  };

  const handleCopyProjectLink = async (project: Project) => {
    const link = getProjectLink(project);
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Project link copied');
    } catch {
      toast.error('Could not copy link. Please copy manually.');
      window.prompt('Copy this project link:', link);
    }
  };

  const handleShareProjectLink = async (project: Project) => {
    const link = getProjectLink(project);

    if (navigator.share) {
      try {
        await navigator.share({
          title: project.title,
          text: `Check out this World of Stone project: ${project.title}`,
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

  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      {
        id: 'image',
        header: 'Image',
        enableSorting: false,
        cell: ({ row }) => {
          const src = row.original.images?.[0];
          return src ? (
            <img src={src} alt={row.original.title} className='h-11 w-16 rounded-md object-cover border border-admin-border-subtle' />
          ) : (
            <div className='h-11 w-16 rounded-md border border-dashed border-admin-border-subtle bg-admin-surface-2 flex items-center justify-center text-[10px] text-admin-text-muted'>No image</div>
          );
        },
      },
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Project Title',
        cell: ({ row }) => <span className='font-semibold text-admin-text-primary'>{row.original.title}</span>,
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => <span className='text-admin-text-secondary capitalize'>{row.original.category}</span>,
      },
      {
        id: 'linkedJobs',
        header: 'Linked Jobs/Quotes',
        cell: ({ row }) => <span className='text-xs text-admin-text-muted bg-admin-surface-2 px-2 py-1 rounded-full'>{row.original.linkedJobIds?.length ?? 0}</span>,
      },
      {
        id: 'linkedValue',
        header: 'Tracked Value',
        cell: ({ row }) => {
          const value = row.original.linkedJobValueTTD ?? 0;
          return <span className='text-sm font-semibold text-admin-text-primary'>TTD {value.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>;
        },
      },
      {
        id: 'featured',
        accessorKey: 'featured',
        header: 'Featured',
        cell: ({ row }) => (
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${row.original.featured ? 'bg-admin-accent-warning/10 text-admin-accent-warning' : 'bg-admin-accent-info/10 text-admin-accent-info'}`}
          >
            {row.original.featured ? 'Yes' : 'No'}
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
                handleCopyProjectLink(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Copy project link'
            >
              <HiLink size={16} className='text-admin-text-muted hover:text-admin-accent-primary' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleShareProjectLink(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Share project link'
            >
              <HiShare size={16} className='text-admin-text-muted hover:text-admin-accent-info' />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCopyTestimonialLink(row.original);
              }}
              className='p-1.5 hover:bg-admin-surface-2 rounded-lg transition-colors'
              title='Copy testimonial link'
            >
              <HiLink size={16} className='text-admin-text-muted hover:text-admin-accent-warning' />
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
      title: '',
      description: '',
      category: 'kitchen',
      location: '',
      images: [],
      linkedMaterialIds: [],
      linkedMaterialNames: [],
      linkedJobIds: [],
      linkedJobNumbers: [],
      linkedJobStatuses: [],
      linkedJobValueTTD: 0,
      materialTypes: [],
      materialUses: [],
      colors: [],
      featured: false,
    });
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (project: Project) => {
    setForm({
      title: project.title,
      description: project.description,
      category: project.category,
      location: project.location ?? '',
      images: project.images ?? [],
      linkedMaterialIds: project.linkedMaterialIds ?? [],
      linkedMaterialNames: project.linkedMaterialNames ?? [],
      linkedJobIds: project.linkedJobIds ?? [],
      linkedJobNumbers: project.linkedJobNumbers ?? [],
      linkedJobStatuses: project.linkedJobStatuses ?? [],
      linkedJobValueTTD: project.linkedJobValueTTD ?? 0,
      materialTypes: project.materialTypes ?? [],
      materialUses: project.materialUses ?? [],
      colors: project.colors ?? [],
      featured: project.featured,
    });
    setEditingId(project.id);
    setFormOpen(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (name === 'category') {
      setForm((prev) => ({
        ...prev,
        category: value as Project['category'],
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (form.images.length > 5) {
        toast.error('A project can include up to 5 images.');
        return;
      }

      const data = {
        title: form.title,
        description: form.description,
        category: form.category as Project['category'],
        location: form.location,
        images: form.images,
        linkedMaterialIds: form.linkedMaterialIds,
        linkedMaterialNames: form.linkedMaterialNames,
        linkedJobIds: form.linkedJobIds,
        linkedJobNumbers: form.linkedJobNumbers,
        linkedJobStatuses: form.linkedJobStatuses,
        linkedJobValueTTD: form.linkedJobValueTTD,
        materialTypes: form.materialTypes,
        materialUses: form.materialUses,
        colors: form.colors,
        featured: form.featured,
      };

      if (editingId) {
        await updateProject(editingId, data);
        toast.success('Project updated successfully');
        await triggerContentRevalidation({ entity: 'projects', projectId: editingId });
      } else {
        const createdId = await createProject(data as Omit<Project, 'id' | 'createdAt'>);
        toast.success('Project created successfully');
        await triggerContentRevalidation({ entity: 'projects', projectId: createdId });
      }

      invalidateCache(CACHE_KEYS.PROJECTS);
      closeModal();
      await loadProjects(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save project');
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
    if (!confirm('Delete this project?')) return;
    try {
      await deleteProject(id);
      toast.success('Project deleted successfully');
      await triggerContentRevalidation({ entity: 'projects' });
      invalidateCache(CACHE_KEYS.PROJECTS);
      await loadProjects(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete project');
    }
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-admin-text-primary'>Projects</h1>
          <p className='text-admin-text-secondary text-sm'>Showcase completed projects and case studies.</p>
        </div>
        <button
          onClick={openNew}
          className='flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white text-xs font-semibold uppercase tracking-wider hover:bg-admin-accent-primary-hover transition-colors rounded-lg'
        >
          <HiPlus size={14} />
          New Project
        </button>
      </div>

      {loading ? (
        <AdminTableSkeleton columns={6} />
      ) : (
        <AdminDataTable
          columns={columns}
          data={projects}
          searchColumn='title'
          searchPlaceholder='Search by project title or category…'
          pageSize={15}
          emptyState={
            <div className='flex flex-col items-center gap-3'>
              <p className='text-admin-text-muted text-sm'>No projects found.</p>
              <button onClick={openNew} className='text-sm font-medium text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                Create your first project →
              </button>
            </div>
          }
        />
      )}

      {formOpen && <EditModal form={form} setForm={setForm} onSave={handleSave} onClose={closeModal} isClosing={isClosing} materialCatalog={materialCatalog} jobsCatalog={jobsCatalog} />}
    </div>
  );
}

function EditModal({
  form,
  setForm,
  onSave,
  onClose,
  isClosing,
  materialCatalog,
  jobsCatalog,
}: {
  form: any;
  setForm: (form: any) => void;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  isClosing: boolean;
  materialCatalog: Product[];
  jobsCatalog: Job[];
}) {
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [jobSearch, setJobSearch] = useState('');
  const [jobsOpen, setJobsOpen] = useState(false);
  const materialsPanelRef = useRef<HTMLDivElement | null>(null);
  const jobsPanelRef = useRef<HTMLDivElement | null>(null);

  const filteredMaterials = materialCatalog.filter((material) => {
    const q = materialSearch.trim().toLowerCase();
    if (!q) return true;
    return material.name.toLowerCase().includes(q);
  });

  const filteredJobs = jobsCatalog
    .filter((job) => ['accepted', 'in_progress', 'completed', 'invoiced', 'paid'].includes(job.status))
    .filter((job) => {
      const q = jobSearch.trim().toLowerCase();
      if (!q) return true;
      return job.jobNumber.toLowerCase().includes(q) || job.clientName.toLowerCase().includes(q) || job.title.toLowerCase().includes(q) || job.status.toLowerCase().includes(q);
    });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value });
  };

  useEffect(() => {
    if (!materialsOpen && !jobsOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const targetNode = event.target as Node | null;
      if (targetNode && materialsPanelRef.current && !materialsPanelRef.current.contains(targetNode)) {
        setMaterialsOpen(false);
      }
      if (targetNode && jobsPanelRef.current && !jobsPanelRef.current.contains(targetNode)) {
        setJobsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMaterialsOpen(false);
        setJobsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [materialsOpen, jobsOpen]);

  const toggleMaterial = (material: Product) => {
    const selected = new Set<string>(form.linkedMaterialIds ?? []);
    if (selected.has(material.id)) {
      selected.delete(material.id);
    } else {
      selected.add(material.id);
    }

    const selectedMaterials = materialCatalog.filter((item) => selected.has(item.id));
    setForm({
      ...form,
      linkedMaterialIds: Array.from(selected),
      linkedMaterialNames: selectedMaterials.map((item) => item.name),
      materialTypes: Array.from(new Set(selectedMaterials.map((item) => item.materialType))),
      materialUses: Array.from(new Set(selectedMaterials.flatMap((item) => item.categories ?? []))),
      colors: Array.from(new Set(selectedMaterials.flatMap((item) => [item.color, ...(item.colorTags ?? [])]).filter(Boolean))),
    });
  };

  const toggleJob = (job: Job) => {
    const selected = new Set<string>(form.linkedJobIds ?? []);
    if (selected.has(job.id)) {
      selected.delete(job.id);
    } else {
      selected.add(job.id);
    }

    const selectedJobs = jobsCatalog.filter((item) => selected.has(item.id));
    const linkedJobValueTTD = selectedJobs.reduce((sum, item) => sum + (item.totalAmountTTD || 0), 0);

    setForm({
      ...form,
      linkedJobIds: Array.from(selected),
      linkedJobNumbers: selectedJobs.map((item) => item.jobNumber),
      linkedJobStatuses: selectedJobs.map((item) => item.status),
      linkedJobValueTTD,
    });
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-admin-overlay-bg backdrop-blur-md p-4 ${isClosing ? 'animate-modal-backdrop-out' : ''}`}>
      <div
        className={`w-full max-w-2xl bg-admin-surface border border-admin-border-subtle rounded-xl shadow-lg max-h-[90vh] overflow-y-auto ${isClosing ? 'animate-modal-panel-out' : 'animate-modal-panel'}`}
      >
        <div className='flex items-center justify-between gap-3 px-6 py-5 border-b border-admin-border-subtle bg-admin-surface-2 sticky top-0'>
          <div>
            <h2 className='font-semibold text-admin-text-primary'>Project</h2>
            <p className='text-xs text-admin-text-muted mt-0.5'>Create or edit a project</p>
          </div>
          <button onClick={onClose} className='p-1.5 hover:bg-admin-surface rounded-lg transition-colors'>
            <HiX size={18} className='text-admin-text-secondary' />
          </button>
        </div>
        <form onSubmit={onSave} className='px-6 py-6 space-y-4'>
          <div>
            <label className='admin-label'>Project Title *</label>
            <input type='text' name='title' value={form.title} onChange={handleChange} required className='admin-input' placeholder='Project title' />
          </div>
          <div>
            <label className='admin-label'>Location</label>
            <input type='text' name='location' value={form.location ?? ''} onChange={handleChange} className='admin-input' placeholder='e.g. Port of Spain, Trinidad' />
          </div>
          <div>
            <label className='admin-label'>Category *</label>
            <select name='category' value={form.category} onChange={handleChange} required className='admin-input'>
              <option value='kitchen'>Kitchen</option>
              <option value='flooring'>Flooring</option>
              <option value='commercial'>Commercial</option>
              <option value='bathroom'>Bathroom</option>
              <option value='outdoor'>Outdoor</option>
              <option value='other'>Other</option>
            </select>
          </div>
          <div>
            <label className='admin-label'>Description *</label>
            <textarea
              name='description'
              value={form.description}
              onChange={handleChange}
              rows={4}
              required
              className='admin-input resize-none'
              placeholder='Describe the scope, materials used, and outcome for this project…'
            />
            <p className='mt-1 text-xs text-admin-text-muted'>This description is shown on the public project page.</p>
          </div>

          <div>
            <ImageUploader value={form.images ?? []} onChange={(urls) => setForm({ ...form, images: urls })} maxImages={5} label='Project Images' showUploadedImages />
          </div>

          <div>
            <label className='admin-label'>Materials Used</label>
            <div ref={materialsPanelRef} className='relative'>
              <button
                type='button'
                onClick={() => setMaterialsOpen((prev) => !prev)}
                className='w-full flex items-center justify-between gap-3 rounded-lg border border-admin-border-subtle bg-admin-surface px-3 py-2.5 text-left hover:border-admin-border transition-colors'
              >
                <span className='text-sm text-admin-text-primary'>
                  {(form.linkedMaterialIds ?? []).length > 0 ? `${(form.linkedMaterialIds ?? []).length} material(s) selected` : 'Select materials'}
                </span>
                <span className='text-admin-text-muted text-xs'>{materialsOpen ? 'Hide' : 'Browse'}</span>
              </button>

              {materialsOpen && (
                <div className='absolute z-20 mt-2 w-full rounded-lg border border-admin-border-subtle bg-admin-surface p-2 shadow-lg'>
                  <input type='text' value={materialSearch} onChange={(e) => setMaterialSearch(e.target.value)} className='admin-input mb-2' placeholder='Search materials by name...' />
                  <div className='max-h-52 overflow-y-auto rounded-lg border border-admin-border-subtle p-2 space-y-1'>
                    {filteredMaterials.map((material) => {
                      const checked = (form.linkedMaterialIds ?? []).includes(material.id);
                      return (
                        <label key={material.id} className='flex items-center gap-2 px-2 py-1.5 rounded hover:bg-admin-surface-2 cursor-pointer'>
                          <input type='checkbox' checked={checked} onChange={() => toggleMaterial(material)} />
                          <span className='text-sm text-admin-text-primary truncate'>{material.name}</span>
                          <span className='ml-auto text-xs text-admin-text-muted capitalize'>{material.materialType}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className='mt-2 flex flex-wrap gap-1.5'>
              {(form.linkedMaterialNames ?? []).slice(0, 8).map((name: string) => (
                <span key={name} className='inline-flex items-center rounded-full bg-admin-accent-primary-light px-2 py-0.5 text-[11px] text-admin-accent-primary-dark'>
                  {name}
                </span>
              ))}
              {(form.linkedMaterialNames ?? []).length > 8 && (
                <span className='inline-flex items-center rounded-full bg-admin-surface-2 px-2 py-0.5 text-[11px] text-admin-text-muted'>+{(form.linkedMaterialNames ?? []).length - 8} more</span>
              )}
            </div>
            <p className='text-xs text-admin-text-muted mt-1'>{(form.linkedMaterialIds ?? []).length} material(s) selected</p>
          </div>

          <div>
            <label className='admin-label'>Linked Quotes / Jobs</label>
            <div ref={jobsPanelRef} className='relative'>
              <button
                type='button'
                onClick={() => setJobsOpen((prev) => !prev)}
                className='w-full flex items-center justify-between gap-3 rounded-lg border border-admin-border-subtle bg-admin-surface px-3 py-2.5 text-left hover:border-admin-border transition-colors'
              >
                <span className='text-sm text-admin-text-primary'>
                  {(form.linkedJobIds ?? []).length > 0 ? `${(form.linkedJobIds ?? []).length} quote/job record(s) selected` : 'Select quotes/jobs'}
                </span>
                <span className='text-admin-text-muted text-xs'>{jobsOpen ? 'Hide' : 'Browse'}</span>
              </button>

              {jobsOpen && (
                <div className='absolute z-20 mt-2 w-full rounded-lg border border-admin-border-subtle bg-admin-surface p-2 shadow-lg'>
                  <input type='text' value={jobSearch} onChange={(e) => setJobSearch(e.target.value)} className='admin-input mb-2' placeholder='Search by job #, client, title, status...' />
                  <div className='max-h-52 overflow-y-auto rounded-lg border border-admin-border-subtle p-2 space-y-1'>
                    {filteredJobs.map((job) => {
                      const checked = (form.linkedJobIds ?? []).includes(job.id);
                      return (
                        <label key={job.id} className='flex items-start gap-2 px-2 py-1.5 rounded hover:bg-admin-surface-2 cursor-pointer'>
                          <input type='checkbox' checked={checked} onChange={() => toggleJob(job)} className='mt-0.5' />
                          <div className='min-w-0'>
                            <p className='text-sm text-admin-text-primary truncate'>
                              #{job.jobNumber} • {job.clientName}
                            </p>
                            <p className='text-xs text-admin-text-muted truncate'>
                              {job.title} • {job.status.replace('_', ' ')}
                            </p>
                          </div>
                          <span className='ml-auto text-xs text-admin-text-muted'>TTD {job.totalAmountTTD.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className='mt-2 flex flex-wrap gap-1.5'>
              {(form.linkedJobNumbers ?? []).slice(0, 8).map((jobNumber: string) => (
                <span key={jobNumber} className='inline-flex items-center rounded-full bg-admin-accent-info/20 px-2 py-0.5 text-[11px] text-admin-accent-info'>
                  #{jobNumber}
                </span>
              ))}
              {(form.linkedJobNumbers ?? []).length > 8 && (
                <span className='inline-flex items-center rounded-full bg-admin-surface-2 px-2 py-0.5 text-[11px] text-admin-text-muted'>+{(form.linkedJobNumbers ?? []).length - 8} more</span>
              )}
            </div>
            <p className='text-xs text-admin-text-muted mt-1'>
              {(form.linkedJobIds ?? []).length} linked quote/job record(s) • tracked value TTD{' '}
              {(form.linkedJobValueTTD ?? 0).toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          <div>
            <label className='admin-label'>
              <input type='checkbox' name='featured' checked={form.featured} onChange={handleChange} className='mr-2' />
              Featured on Homepage
            </label>
          </div>
          <div className='flex items-center justify-end gap-3 pt-4 border-t border-admin-border-subtle'>
            <button type='button' onClick={onClose} className='px-4 py-2 text-sm font-medium text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
              Cancel
            </button>
            <button type='submit' className='px-6 py-2 text-sm font-semibold bg-admin-accent-primary text-white rounded-lg hover:bg-admin-accent-primary-hover transition-colors'>
              Save Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
