import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { HiArrowTopRightOnSquare } from 'react-icons/hi2';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import { getApprovedTestimonials, getProjectById } from '@/lib/firestore';
import { getSiteUrl } from '@/lib/seo/config';
import { buildProjectJsonLd } from '@/lib/seo/knowledgeGraph';
import type { MaterialType, Project } from '@/types';
import TestimonialCard from '@/components/TestimonialCard';
import ProjectConnectSection from '@/components/project/ProjectConnectSection';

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
  const siteUrl = getSiteUrl();

  if (!project) {
    return {
      title: 'Project Not Found',
    };
  }

  return {
    title: `${project.title} | Project`,
    description: project.description,
    alternates: {
      canonical: `${siteUrl}/projects/${project.id}`,
    },
    openGraph: {
      title: `${project.title} | World of Stone Projects`,
      description: project.description,
      url: `${siteUrl}/projects/${project.id}`,
      type: 'website',
      images: project.images?.[0]
        ? [
            {
              url: project.images[0],
              alt: project.title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${project.title} | World of Stone Projects`,
      description: project.description,
      images: project.images?.[0] ? [project.images[0]] : undefined,
    },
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
  const primaryImage = project.images?.[0];
  const galleryImages = (project.images ?? []).slice(1);
  const projectJsonLd = buildProjectJsonLd(project);

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }} />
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

          <div className='grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-8 lg:gap-10'>
            <div>
              <div className='relative aspect-4/3 overflow-hidden rounded-2xl border border-border bg-surface-2'>
                {primaryImage ? (
                  <Image src={primaryImage} alt={`${project.title} main image`} fill sizes='(max-width: 1024px) 100vw, 58vw' className='object-cover' priority />
                ) : (
                  <div className='absolute inset-0 stone-texture' />
                )}
              </div>

              {galleryImages.length > 0 && (
                <div className='mt-4 grid grid-cols-2 gap-3'>
                  {galleryImages.map((image, index) => (
                    <div key={`${image}-${index + 1}`} className='relative aspect-4/3 overflow-hidden rounded-xl border border-border bg-surface-2'>
                      <Image src={image} alt={`${project.title} image ${index + 2}`} fill sizes='(max-width: 1024px) 50vw, 28vw' className='object-cover' />
                    </div>
                  ))}
                </div>
              )}

              {project.beforeImages && project.beforeImages.length > 0 && (
                <div className='mt-6 rounded-2xl border border-border bg-[linear-gradient(180deg,rgba(255,255,255,0.97),rgba(246,242,234,0.92))] p-4 sm:p-5'>
                  <h2 className='font-display text-2xl font-semibold mb-3'>Before Images</h2>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                    {project.beforeImages.map((image, index) => (
                      <div key={`${image}-${index}`} className='relative aspect-4/3 overflow-hidden rounded-xl border border-border bg-surface-2'>
                        <Image src={image} alt={`${project.title} before image ${index + 1}`} fill sizes='(max-width: 1024px) 50vw, 28vw' className='object-cover' />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className='rounded-2xl border border-border bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(246,242,234,0.95))] p-5 h-fit space-y-5'>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-1'>Location</p>
                <p className='text-sm'>{project.location || 'Not specified'}</p>
              </div>
              <div>
                <p className='text-xs uppercase tracking-wider text-foreground-muted mb-2'>Materials</p>
                <div className='flex flex-wrap gap-2'>
                  {(project.linkedMaterialNames ?? []).length > 0 ? (
                    project.linkedMaterialNames?.map((material, index) => {
                      const linkedId = project.linkedMaterialIds?.[index];
                      if (!linkedId) {
                        return (
                          <span key={`${material}-${index}`} className='px-2 py-1 text-xs border border-border text-foreground-muted'>
                            {material}
                          </span>
                        );
                      }

                      return (
                        <Link
                          key={`${material}-${linkedId}`}
                          href={`/product/${linkedId}`}
                          className='inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-gold/35 bg-gold/10 text-gold hover:bg-gold hover:text-background hover:border-gold transition-colors rounded-md'
                          title={`View material: ${material}`}
                        >
                          {material}
                          <HiArrowTopRightOnSquare size={12} aria-hidden='true' />
                        </Link>
                      );
                    })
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
            </aside>
          </div>

          <section className='mt-12 border-t border-border pt-10'>
            <div className='flex items-center justify-between gap-3 mb-6'>
              <div>
                <p className='text-xs uppercase tracking-[0.18em] text-foreground-muted mb-1'>Client Feedback</p>
                <h2 className='font-display text-3xl font-semibold'>Testimonials for This Project</h2>
              </div>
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

          <ProjectConnectSection projectTitle={project.title} categoryLabel={CATEGORY_LABELS[project.category]} />
        </div>
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
