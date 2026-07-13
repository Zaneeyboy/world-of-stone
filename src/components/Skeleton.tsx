export function SkeletonCard() {
  return (
    <div className='bg-surface border border-border animate-pulse'>
      <div className='aspect-4/3 bg-surface-2' />
      <div className='p-4 space-y-3'>
        <div className='flex items-start justify-between gap-2'>
          <div className='h-5 bg-surface-2 rounded w-2/3' />
          <div className='h-4 bg-surface-2 rounded w-12' />
        </div>
        <div className='flex gap-1.5'>
          <div className='h-3.5 bg-surface-2 rounded w-10' />
          <div className='h-3.5 bg-surface-2 rounded w-10' />
        </div>
        <div className='space-y-1.5'>
          <div className='h-3 bg-surface-2 rounded w-full' />
          <div className='h-3 bg-surface-2 rounded w-4/5' />
        </div>
        <div className='pt-2 border-t border-border flex items-center justify-between'>
          <div className='h-4 bg-surface-2 rounded w-20' />
          <div className='h-8 bg-surface-2 rounded w-24' />
        </div>
      </div>
    </div>
  );
}

export function SkeletonProjectCard() {
  return (
    <div className='bg-surface border border-border animate-pulse'>
      <div className='aspect-4/3 bg-surface-2' />
      <div className='p-5 space-y-2'>
        <div className='h-5 bg-surface-2 rounded w-3/4' />
        <div className='h-3 bg-surface-2 rounded w-full' />
        <div className='h-3 bg-surface-2 rounded w-2/3' />
      </div>
    </div>
  );
}

export function ProductListingSkeletonCard() {
  return (
    <div className='relative overflow-hidden rounded-xl border border-border bg-surface animate-pulse'>
      <div className='relative aspect-4/5.5 bg-surface-2'>
        <div className='absolute right-3 top-3 flex flex-col items-end gap-1.5'>
          <div className='h-5 w-16 rounded-full bg-surface/70' />
          <div className='h-5 w-20 rounded-full bg-surface/70' />
        </div>
        <div className='absolute inset-x-0 bottom-0 p-3 sm:p-4'>
          <div className='space-y-2'>
            <div className='h-3 w-24 rounded bg-surface/70' />
            <div className='h-6 w-2/3 rounded bg-surface/70' />
            <div className='h-3 w-1/2 rounded bg-surface/70' />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className='max-w-7xl mx-auto px-6 lg:px-8 py-8'>
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14'>
        <div className='lg:max-w-130 animate-pulse'>
          <div className='relative aspect-3/4 overflow-hidden rounded-2xl border border-border bg-surface-2 mb-3' />
          <div className='flex gap-2.5 overflow-x-auto pb-1'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className='relative shrink-0 w-20 h-24 rounded-xl border-2 border-border bg-surface-2' />
            ))}
          </div>
        </div>

        <div className='animate-pulse flex flex-col gap-5 lg:gap-6'>
          <div className='flex items-center gap-3'>
            <div className='h-6 w-20 rounded bg-surface-2' />
            <div className='h-4 w-24 rounded bg-surface-2' />
          </div>

          <div className='h-12 w-4/5 rounded bg-surface-2' />

          <div className='flex items-center gap-3'>
            <div className='h-10 w-24 rounded-lg bg-surface-2' />
            <div className='h-10 w-24 rounded-lg bg-surface-2' />
          </div>

          <div className='h-12 w-full rounded bg-surface-2' />

          <div className='py-4 border-y border-border space-y-3'>
            <div className='h-10 w-1/2 rounded bg-surface-2' />
            <div className='h-10 w-1/2 rounded bg-surface-2' />
          </div>

          <div className='space-y-2'>
            <div className='h-4 w-24 rounded bg-surface-2' />
            <div className='h-3 w-full rounded bg-surface-2' />
            <div className='h-3 w-5/6 rounded bg-surface-2' />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className='h-16 rounded border border-border bg-surface-2' />
            ))}
          </div>

          <div className='h-12 w-56 rounded bg-surface-2' />
        </div>
      </div>
    </div>
  );
}
