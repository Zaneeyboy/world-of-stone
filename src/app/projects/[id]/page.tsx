import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import { getApprovedTestimonials, getProjectById } from '@/lib/firestore';
import type { MaterialType, Project } from '@/types';
import TestimonialCard from '@/components/TestimonialCard';

interface Props {
  params: Promise<{ id: string }>;
}

const CATEGORY_LABELS: Record<Project['category'], string> = {
  kitchen: 'Kitchen',
  flooring: 'Flooring',
  commercial: 'Commercial',
  bathroom: 'Bathroom',
  outdoor: 'Outdoor',
  other: 'Other',
};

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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    return {
      title: 'Project Not Found',
    };
  }

  return {
    title: `${project.title} | Project`,
    description: project.description,
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const [project, approvedTestimonials] = await Promise.all([getProjectById(id), getApprovedTestimonials(300)]);

  if (!project) {
    return (
      <>
        <Navbar />
        <PageWrapper>
          <div className='max-w-4xl mx-auto px-6 lg:px-8 py-20 text-center'>
            <h1 className='font-display text-4xl font-semibold mb-3'>Project Not Found</h1>
            <p className='text-foreground-muted mb-8'>The project you requested is unavailable.</p>
            <Link href='/projects' className='inline-flex items-center gap-2 px-6 py-3 border border-gold text-gold hover:bg-gold hover:text-background transition-colors'>
              Back to Projects
            </Link>
          </div>
        </PageWrapper>
        <Footer />
        <WhatsAppButton variant='floating' />
      </>
    );
  }

  const linkedTestimonials = approvedTestimonials.filter((testimonial) => testimonial.linkedProjectId === project.id).slice(0, 6);

  return (
    <>
      <Navbar />
      <PageWrapper>
        <div className='max-w-6xl mx-auto px-6 lg:px-8 py-12 sm:py-16'>
          <Link href='/projects' className='text-sm text-gold hover:text-gold-light transition-colors'>
            ← Back to Projects
          </Link>

          <div className='mt-5 mb-8'>
            <div className='flex flex-wrap items-center gap-2 mb-3'>
              <span className='px-2 py-1 text-xs uppercase tracking-wider border border-gold/40 text-gold'>{CATEGORY_LABELS[project.category]}</span>
              {project.featured && <span className='px-2 py-1 text-xs uppercase tracking-wider border border-gold/40 text-gold'>Featured</span>}
            </div>
            <h1 className='font-display text-4xl sm:text-5xl font-semibold mb-3'>{project.title}</h1>
            <p className='text-foreground-muted leading-relaxed'>{project.description}</p>
          </div>

          <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
            <div className='lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4'>
              {(project.images ?? []).map((image, index) => (
                <div key={`${image}-${index}`} className='relative aspect-4/3 overflow-hidden border border-border bg-surface-2'>
                  <Image src={image} alt={`${project.title} image ${index + 1}`} fill sizes='(max-width: 1024px) 100vw, 66vw' className='object-cover' />
                </div>
              ))}
            </div>

            <aside className='border border-border bg-surface p-5 h-fit space-y-5'>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-1'>Location</p>
                <p className='text-sm'>{project.location || 'Not specified'}</p>
              </div>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-2'>Materials</p>
                <div className='flex flex-wrap gap-2'>
                  {(project.linkedMaterialNames ?? []).length > 0 ? (
                    project.linkedMaterialNames?.map((material) => (
                      <span key={material} className='px-2 py-1 text-xs border border-border text-foreground-muted'>
                        {material}
                      </span>
                    ))
                  ) : (
                    <span className='text-sm text-foreground-muted'>Not specified</span>
                  )}
                </div>
              </div>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-2'>Material Types</p>
                <div className='flex flex-wrap gap-2'>
                  {(project.materialTypes ?? []).length > 0 ? (
                    project.materialTypes?.map((materialType) => (
                      <span key={materialType} className='px-2 py-1 text-xs border border-border text-foreground-muted'>
                        {MATERIAL_LABELS[materialType]}
                      </span>
                    ))
                  ) : (
                    <span className='text-sm text-foreground-muted'>Not specified</span>
                  )}
                </div>
              </div>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-2'>Material Uses</p>
                <div className='flex flex-wrap gap-2'>
                  {(project.materialUses ?? []).length > 0 ? (
                    project.materialUses?.map((use) => (
                      <span key={use} className='px-2 py-1 text-xs border border-border text-foreground-muted'>
                        {use}
                      </span>
                    ))
                  ) : (
                    <span className='text-sm text-foreground-muted'>Not specified</span>
                  )}
                </div>
              </div>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-2'>Colors</p>
                <div className='flex flex-wrap gap-2'>
                  {(project.colors ?? []).length > 0 ? (
                    project.colors?.map((color) => (
                      <span key={color} className='px-2 py-1 text-xs border border-border text-foreground-muted'>
                        {color}
                      </span>
                    ))
                  ) : (
                    <span className='text-sm text-foreground-muted'>Not specified</span>
                  )}
                </div>
              </div>
              <div className='pt-2 border-t border-border'>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-2'>Client Follow Up</p>
                <Link
                  href={`/testimonials?projectId=${project.id}&projectTitle=${encodeURIComponent(project.title)}`}
                  className='inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider border border-gold/60 text-gold hover:bg-gold hover:text-background transition-colors'
                >
                  Share Testimonial Link
                </Link>
              </div>
            </aside>
          </div>

          <section className='mt-12 border-t border-border pt-10'>
            <div className='flex items-center justify-between gap-3 mb-6'>
              <div>
                <p className='text-xs uppercase tracking-[0.18em] text-foreground-muted mb-1'>Client Feedback</p>
                <h2 className='font-display text-3xl font-semibold'>Testimonials for This Project</h2>
              </div>
              <Link
                href={`/testimonials?projectId=${project.id}&projectTitle=${encodeURIComponent(project.title)}`}
                className='inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider border border-gold/60 text-gold hover:bg-gold hover:text-background transition-colors'
              >
                Request New Testimonial
              </Link>
            </div>

            {linkedTestimonials.length > 0 ? (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
                {linkedTestimonials.map((testimonial) => (
                  <TestimonialCard key={testimonial.id} testimonial={testimonial} />
                ))}
              </div>
            ) : (
              <p className='text-sm text-foreground-muted'>No approved testimonials are linked to this project yet.</p>
            )}
          </section>
        </div>
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
