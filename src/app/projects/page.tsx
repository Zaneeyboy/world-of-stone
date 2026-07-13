import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import { getProjects } from '@/lib/firestore';
import ProjectsClient from './ProjectsClient';

export const metadata: Metadata = {
  title: 'Our Projects',
  description: 'Browse our portfolio of completed stone installation projects — kitchens, flooring, commercial spaces, and more.',
};

export const revalidate = 60;

export default async function ProjectsPage() {
  const projects = await getProjects().catch(() => []);

  return (
    <>
      <Navbar />
      <PageWrapper>
        {/* Header */}
        <div className='border-b border-border bg-surface'>
          <div className='max-w-7xl mx-auto px-6 lg:px-8 py-16'>
            <div className='flex items-center gap-3 mb-3'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>Our Work</span>
            </div>
            <h1 className='font-display text-4xl md:text-5xl font-semibold mb-3'>Client Projects</h1>
            <p className='text-foreground-muted max-w-xl text-sm leading-relaxed'>
              Explore completed installations with detailed materials, location context, and application use-cases across residential and commercial spaces.
            </p>
          </div>
        </div>

        <ProjectsClient projects={projects} />
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
