import Image from 'next/image';
import cfImageLoader from '@/lib/cfImageLoader';
import { parseBlogContent } from '@/lib/blogContent';
import BlogResourceLinkCard from '@/components/blog/BlogResourceLinkCard';

interface Props {
  body: string;
}

export default function BlogContentRenderer({ body }: Props) {
  const blocks = parseBlogContent(body);

  const isHttpUrl = (value: string): boolean => /^https?:\/\//i.test(value.trim());

  if (!blocks.length) {
    return <p className='text-foreground-muted'>No article content yet.</p>;
  }

  return (
    <div className='space-y-6'>
      {blocks.map((block) => {
        if (block.type === 'heading2') {
          return (
            <h2 key={block.id} className='font-display text-3xl text-foreground leading-tight pt-4'>
              {block.text}
            </h2>
          );
        }

        if (block.type === 'heading3') {
          return (
            <h3 key={block.id} className='font-display text-2xl text-foreground leading-tight pt-2'>
              {block.text}
            </h3>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote key={block.id} className='border-l-2 border-gold pl-5 italic text-foreground/85 text-lg leading-relaxed'>
              {block.text}
            </blockquote>
          );
        }

        if (block.type === 'unordered-list') {
          const items = (block.listItems ?? []).filter((item) => item.trim().length > 0);
          if (!items.length) return null;
          return (
            <ul key={block.id} className='list-disc pl-6 space-y-2 text-[15px] leading-8 text-foreground-muted marker:text-gold'>
              {items.map((item, idx) => (
                <li key={`${block.id}-${idx}`}>{item}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ordered-list') {
          const items = (block.listItems ?? []).filter((item) => item.trim().length > 0);
          if (!items.length) return null;
          return (
            <ol key={block.id} className='list-decimal pl-6 space-y-2 text-[15px] leading-8 text-foreground-muted marker:text-gold'>
              {items.map((item, idx) => (
                <li key={`${block.id}-${idx}`}>{item}</li>
              ))}
            </ol>
          );
        }

        if (block.type === 'sources') {
          const items = (block.listItems ?? []).map((item) => item.trim()).filter((item) => item.length > 0);
          if (!items.length) return null;

          return (
            <section key={block.id} className='rounded-xl border border-border bg-surface/30 p-5'>
              <h3 className='font-display text-2xl text-foreground mb-3'>Sources</h3>
              <ul className='list-disc pl-5 space-y-2 text-[14px] leading-7 text-foreground-muted marker:text-gold'>
                {items.map((item, idx) => (
                  <li key={`${block.id}-source-${idx}`}>
                    {isHttpUrl(item) ? (
                      <a href={item} target='_blank' rel='noopener noreferrer' className='text-[#8b5b10] hover:text-[#734a0d] underline underline-offset-2 break-all'>
                        {item}
                      </a>
                    ) : (
                      <span>{item}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        }

        if (block.type === 'link') {
          const href = (block.url ?? '').trim();
          if (!href) return null;
          const label = (block.text ?? '').trim() || href;
          const note = (block.caption ?? '').trim();

          return <BlogResourceLinkCard key={block.id} label={label} href={href} note={note} />;
        }

        if (block.type === 'table') {
          const headers = (block.tableHeaders ?? []).filter((item) => item.trim().length > 0);
          const rows = (block.tableRows ?? []).filter((row) => row.some((cell) => cell.trim().length > 0));
          if (!headers.length && !rows.length) return null;

          return (
            <div key={block.id} className='overflow-x-auto rounded-xl border border-border'>
              <table className='w-full text-sm'>
                {headers.length > 0 && (
                  <thead className='bg-surface'>
                    <tr>
                      {headers.map((header, idx) => (
                        <th key={`${block.id}-h-${idx}`} className='px-4 py-2.5 text-left font-semibold text-foreground border-b border-border'>
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {rows.map((row, rowIdx) => (
                    <tr key={`${block.id}-r-${rowIdx}`} className='border-b border-border last:border-b-0'>
                      {row.map((cell, colIdx) => (
                        <td key={`${block.id}-r-${rowIdx}-c-${colIdx}`} className='px-4 py-2.5 text-foreground-muted'>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'image' && block.url) {
          return (
            <figure key={block.id} className='space-y-2'>
              <div className='relative aspect-video rounded-xl overflow-hidden border border-border'>
                <Image src={block.url} alt={block.alt || 'Blog image'} fill loader={cfImageLoader} sizes='(max-width: 1024px) 100vw, 1024px' quality={90} className='object-cover' />
              </div>
              {block.caption && <figcaption className='text-xs text-foreground-muted'>{block.caption}</figcaption>}
            </figure>
          );
        }

        return (
          <p key={block.id} className='text-[15px] leading-8 text-foreground-muted'>
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
