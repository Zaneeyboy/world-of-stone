'use client';

import { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { HiLink, HiOutlineMail } from 'react-icons/hi';
import { FaWhatsapp, FaFacebookF, FaLinkedinIn, FaXTwitter } from 'react-icons/fa6';

type Props = {
  title: string;
  excerpt: string;
  url: string;
};

function shareUrl(base: string, params: Record<string, string>): string {
  const query = new URLSearchParams(params);
  return `${base}?${query.toString()}`;
}

export default function BlogShareActions({ title, excerpt, url }: Props) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  const links = useMemo(
    () => ({
      whatsapp: shareUrl('https://wa.me/', { text: `${title} ${url}` }),
      x: shareUrl('https://twitter.com/intent/tweet', { text: title, url }),
      facebook: shareUrl('https://www.facebook.com/sharer/sharer.php', { u: url }),
      linkedin: shareUrl('https://www.linkedin.com/sharing/share-offsite/', { url }),
      email: shareUrl('mailto:', { subject: title, body: `${excerpt}\n\n${url}` }),
    }),
    [title, excerpt, url],
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      className='rounded-2xl border border-gold/35 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.25),transparent_48%),linear-gradient(135deg,rgba(250,246,233,0.95),rgba(255,255,255,0.98))] p-5 sm:p-6 shadow-[0_12px_30px_rgba(139,91,16,0.12)]'
      aria-label='Share this article'
    >
      <p className='text-[11px] uppercase tracking-[0.18em] text-[#8b5b10] mb-2'>Share This Article</p>
      <p className='text-sm text-foreground-muted mb-4'>Help others discover this guide by sharing it across your networks.</p>
      <div className='flex flex-wrap gap-2.5'>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <button type='button' className='inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#8b5b10] text-white text-sm font-semibold hover:bg-[#734a0d] transition-colors'>
              Share
            </button>
          </Dialog.Trigger>

          <Dialog.Portal>
            <Dialog.Overlay
              forceMount
              className='fixed inset-0 z-[160] bg-black/45 backdrop-blur-[1px] transition-opacity duration-300 ease-out data-[state=open]:opacity-100 data-[state=closed]:opacity-0'
            />
            <Dialog.Content
              forceMount
              className='group fixed left-1/2 top-1/2 z-[170] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-white p-5 shadow-2xl transition-all duration-300 ease-out data-[state=open]:opacity-100 data-[state=open]:scale-100 data-[state=open]:translate-y-0 data-[state=closed]:opacity-0 data-[state=closed]:scale-95 data-[state=closed]:translate-y-2'
            >
              <Dialog.Title className='font-display text-2xl text-foreground'>Share Article</Dialog.Title>
              <Dialog.Description className='mt-1 text-sm text-foreground-muted'>Choose where you want to share this post.</Dialog.Description>

              <div className='mt-4 grid grid-cols-2 gap-2.5'>
                <a
                  href={links.whatsapp}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#25D366]/45 bg-[#25D366]/10 text-sm text-[#145c2f] hover:bg-[#25D366]/18 transition-all duration-300 opacity-0 translate-y-2 group-data-[state=open]:opacity-100 group-data-[state=open]:translate-y-0 delay-75'
                >
                  <FaWhatsapp size={14} />
                  WhatsApp
                </a>
                <a
                  href={links.x}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-400/70 bg-neutral-900 text-sm text-white hover:bg-neutral-800 transition-all duration-300 opacity-0 translate-y-2 group-data-[state=open]:opacity-100 group-data-[state=open]:translate-y-0 delay-100'
                >
                  <FaXTwitter size={13} />X
                </a>
                <a
                  href={links.facebook}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#1877F2]/35 bg-[#1877F2]/10 text-sm text-[#0e4fb0] hover:bg-[#1877F2]/18 transition-all duration-300 opacity-0 translate-y-2 group-data-[state=open]:opacity-100 group-data-[state=open]:translate-y-0 delay-150'
                >
                  <FaFacebookF size={13} />
                  Facebook
                </a>
                <a
                  href={links.linkedin}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#0A66C2]/35 bg-[#0A66C2]/10 text-sm text-[#094a8a] hover:bg-[#0A66C2]/18 transition-all duration-300 opacity-0 translate-y-2 group-data-[state=open]:opacity-100 group-data-[state=open]:translate-y-0 delay-200'
                >
                  <FaLinkedinIn size={13} />
                  LinkedIn
                </a>
                <a
                  href={links.email}
                  className='inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#8b5b10]/35 bg-[#8b5b10]/10 text-sm text-[#6e470d] hover:bg-[#8b5b10]/18 transition-all duration-300 opacity-0 translate-y-2 group-data-[state=open]:opacity-100 group-data-[state=open]:translate-y-0 delay-[250ms]'
                >
                  <HiOutlineMail size={14} />
                  Email
                </a>
              </div>

              <div className='mt-4 flex items-center justify-between gap-2'>
                <button
                  type='button'
                  onClick={copyLink}
                  className='inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-sm text-foreground hover:border-gold/50 transition-colors'
                >
                  <HiLink size={14} />
                  {copied ? 'Copied' : 'Copy Link'}
                </button>

                <Dialog.Close asChild>
                  <button type='button' className='px-3 py-2 rounded-lg border border-border text-sm text-foreground-muted hover:text-foreground transition-colors'>
                    Close
                  </button>
                </Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        <button
          type='button'
          onClick={copyLink}
          className='inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#d4af37]/60 bg-white/75 text-sm text-foreground hover:border-[#b88d20] transition-colors'
        >
          <HiLink size={14} />
          {copied ? 'Copied' : 'Copy Link'}
        </button>
      </div>
    </section>
  );
}
