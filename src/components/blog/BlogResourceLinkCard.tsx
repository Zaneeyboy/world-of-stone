import Link from 'next/link';

interface BlogResourceLinkCardProps {
  label: string;
  href: string;
  note?: string;
}

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

export default function BlogResourceLinkCard({ label, href, note }: BlogResourceLinkCardProps) {
  const cleanHref = href.trim();
  if (!cleanHref) return null;

  const external = isExternal(cleanHref);

  if (external) {
    return (
      <a href={cleanHref} target='_blank' rel='noopener noreferrer' className='block rounded-xl border border-border bg-surface/40 p-4 hover:border-gold/50 transition-colors'>
        <p className='text-[11px] uppercase tracking-[0.15em] text-gold mb-1'>Related Resource</p>
        <p className='font-semibold text-foreground'>{label}</p>
        {note && <p className='mt-1 text-sm text-foreground-muted'>{note}</p>}
      </a>
    );
  }

  return (
    <Link href={cleanHref} className='block rounded-xl border border-border bg-surface/40 p-4 hover:border-gold/50 transition-colors'>
      <p className='text-[11px] uppercase tracking-[0.15em] text-gold mb-1'>Related Resource</p>
      <p className='font-semibold text-foreground'>{label}</p>
      {note && <p className='mt-1 text-sm text-foreground-muted'>{note}</p>}
    </Link>
  );
}
