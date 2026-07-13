import Link from 'next/link';
import type { Project } from '@/types';
import { HiArrowRight } from 'react-icons/hi';

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const categoryLabel = {
    kitchen: 'Kitchen',
    flooring: 'Flooring',
    bathroom: 'Bathroom',
    commercial: 'Commercial',
    outdoor: 'Outdoor',
    other: 'Other',
  }[project.category];

  return (
    <Link href={`/projects/${project.id}`}>
      <div className='group cursor-pointer overflow-hidden rounded-lg border border-border hover:border-gold transition-all duration-300 bg-surface'>
        {/* Image */}
        {project.images[0] && (
          <div className='relative h-64 overflow-hidden bg-surface-2'>
            <img src={project.images[0]} alt={project.title} className='w-full h-full object-cover group-hover:scale-110 transition-transform duration-500' />
            {project.featured && <div className='absolute top-4 left-4 bg-gold text-surface px-3 py-1 rounded text-xs font-semibold'>Featured</div>}
          </div>
        )}

        {/* Content */}
        <div className='p-6 space-y-3'>
          <div className='flex items-start justify-between gap-2'>
            <h3 className='text-lg font-semibold text-foreground line-clamp-2 group-hover:text-gold transition-colors'>{project.title}</h3>
          </div>

          <p className='text-sm text-foreground-muted line-clamp-2'>{project.description}</p>

          <div className='flex items-center justify-between pt-2'>
            <span className='text-xs font-medium text-gold uppercase tracking-wider'>{categoryLabel}</span>
            <HiArrowRight className='text-gold group-hover:translate-x-1 transition-transform' size={18} />
          </div>
        </div>
      </div>
    </Link>
  );
}
