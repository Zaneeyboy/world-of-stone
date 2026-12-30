'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HiArrowRight, HiBell, HiPhone } from 'react-icons/hi';
import { FaWhatsapp } from 'react-icons/fa';
import { getLeads } from '@/lib/firestore';
import { followUpIsOverdue, followUpsDue } from '@/lib/followUps';
import { phoneDigits } from '@/lib/contact';
import type { Lead } from '@/types';

const SHOW = 5;

/** Dashboard card: open leads whose follow-up date is today or earlier. */
export function FollowUpsTodayCard() {
  const [due, setDue] = useState<Lead[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getLeads()
      .then((leads) => {
        if (!cancelled) setDue(followUpsDue(leads));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <section className='rounded-xl border border-admin-border-subtle bg-admin-surface p-5'>
        <h2 className='text-sm font-semibold text-admin-text-primary'>Follow-ups due today</h2>
        <p className='mt-1 text-xs text-admin-text-muted'>Could not load follow-ups. Open Leads to check who is due.</p>
      </section>
    );
  }

  const overdue = due?.filter((l) => followUpIsOverdue(l)).length ?? 0;

  return (
    <section className='rounded-xl border border-admin-border-subtle bg-admin-surface p-5'>
      <div className='flex items-start justify-between gap-4'>
        <div className='flex items-center gap-3'>
          <span className='flex h-10 w-10 items-center justify-center rounded-lg bg-admin-accent-warning-light text-admin-accent-warning'>
            <HiBell size={20} />
          </span>
          <div>
            <h2 className='text-sm font-semibold text-admin-text-primary'>Follow-ups due today</h2>
            <p className='text-xs text-admin-text-muted'>
              {due === null ? 'Checking leads…' : due.length === 0 ? 'Nothing due. You are up to date.' : `${due.length} to follow up${overdue ? `, ${overdue} overdue` : ''}`}
            </p>
          </div>
        </div>
        {due && due.length > 0 && (
          <Link href='/admin/leads?followup=due' className='flex shrink-0 items-center gap-1 text-xs font-semibold text-admin-accent-primary hover:underline'>
            See all <HiArrowRight size={12} />
          </Link>
        )}
      </div>

      {due && due.length > 0 && (
        <ul className='mt-4 divide-y divide-admin-border-subtle'>
          {due.slice(0, SHOW).map((lead) => {
            const digits = phoneDigits(lead.clientPhone);
            const late = followUpIsOverdue(lead);
            return (
              <li key={lead.id} className='flex items-center justify-between gap-3 py-2.5'>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-medium text-admin-text-primary'>{lead.clientName || 'No name'}</p>
                  <p className={`text-xs ${late ? 'text-red-600' : 'text-amber-600'}`}>
                    {late ? 'Overdue since ' : 'Today · '}
                    {new Date(lead.nextActionDate as number).toLocaleDateString('en-TT', { day: 'numeric', month: 'short' })}
                    {lead.tags?.includes('free-measure') ? ' · Free measure' : ''}
                  </p>
                </div>
                {digits && (
                  <div className='flex shrink-0 items-center gap-1'>
                    <a href={`tel:+${digits}`} className='rounded-lg p-2 text-admin-text-muted hover:bg-admin-surface-2 hover:text-admin-accent-primary' aria-label={`Call ${lead.clientName}`}>
                      <HiPhone size={16} />
                    </a>
                    <a
                      href={`https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${lead.clientName || ''}, this is World of Stone following up on your enquiry.`.replace('Hi ,', 'Hi,'))}`}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='rounded-lg p-2 text-admin-text-muted hover:bg-admin-surface-2 hover:text-green-600'
                      aria-label={`WhatsApp ${lead.clientName}`}
                    >
                      <FaWhatsapp size={16} />
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
