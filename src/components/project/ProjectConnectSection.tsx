import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { SiTiktok } from 'react-icons/si';
import { HiMail } from 'react-icons/hi';

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '18686204109';
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '#';
const TIKTOK_URL = process.env.NEXT_PUBLIC_TIKTOK_URL ?? '#';
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? 'info@worldofstone.co.za';

interface ProjectConnectSectionProps {
  projectTitle: string;
  categoryLabel: string;
}

export default function ProjectConnectSection({ projectTitle, categoryLabel }: ProjectConnectSectionProps) {
  return (
    <section className='mt-14 rounded-2xl border border-border bg-[radial-gradient(circle_at_top_left,rgba(212,175,55,0.16),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(246,242,234,0.95))] p-5 sm:p-6'>
      <p className='text-[11px] uppercase tracking-[0.18em] text-gold mb-2'>Project Updates</p>
      <h2 className='font-display text-3xl text-foreground'>Discover More Project Work</h2>
      <p className='mt-2 text-sm text-foreground-muted max-w-2xl'>
        If you liked {projectTitle}, follow us to see more {categoryLabel.toLowerCase()} installations, material combinations, and completed transformations.
      </p>

      <div className='mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
        <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target='_blank' rel='noopener noreferrer' className='rounded-xl border border-border bg-white/85 p-4 hover:border-gold/50 transition-colors'>
          <div className='flex items-center gap-2 text-foreground'>
            <FaWhatsapp size={16} color='#25D366' />
            <span className='font-semibold'>WhatsApp</span>
          </div>
          <p className='mt-1 text-sm text-foreground-muted'>Message us for similar project ideas and timelines.</p>
        </a>

        <a href={INSTAGRAM_URL} target='_blank' rel='noopener noreferrer' className='rounded-xl border border-border bg-white/85 p-4 hover:border-gold/50 transition-colors'>
          <div className='flex items-center gap-2 text-foreground'>
            <FaInstagram size={16} />
            <span className='font-semibold'>Instagram</span>
          </div>
          <p className='mt-1 text-sm text-foreground-muted'>See recent install photos and finish combinations.</p>
        </a>

        <a href={TIKTOK_URL} target='_blank' rel='noopener noreferrer' className='rounded-xl border border-border bg-white/85 p-4 hover:border-gold/50 transition-colors'>
          <div className='flex items-center gap-2 text-foreground'>
            <SiTiktok size={14} />
            <span className='font-semibold'>TikTok</span>
          </div>
          <p className='mt-1 text-sm text-foreground-muted'>Watch quick project clips and transformation walkthroughs.</p>
        </a>

        <a href={`mailto:${CONTACT_EMAIL}`} className='rounded-xl border border-border bg-white/85 p-4 hover:border-gold/50 transition-colors'>
          <div className='flex items-center gap-2 text-foreground'>
            <HiMail size={16} />
            <span className='font-semibold'>Email</span>
          </div>
          <p className='mt-1 text-sm text-foreground-muted'>{CONTACT_EMAIL}</p>
        </a>

        <a href={POCKETCARD_URL} target='_blank' rel='noopener noreferrer' className='rounded-xl border border-border bg-white/85 p-4 hover:border-gold/50 transition-colors'>
          <div className='flex items-center gap-2 text-foreground'>
            <span className='inline-flex h-5 w-5 items-center justify-center rounded bg-gold text-white text-[10px] font-bold'>PC</span>
            <span className='font-semibold'>PocketCard</span>
          </div>
          <p className='mt-1 text-sm text-foreground-muted'>Save our profile and revisit project inspiration anytime.</p>
        </a>
      </div>
    </section>
  );
}
