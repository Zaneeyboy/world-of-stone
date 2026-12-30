'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import AdminShell from '@/components/admin/AdminShell';
import { getClient, getInvoicesForJobs, getJobsByClientId } from '@/lib/firestore';
import { invoicedUnpaidTTD, sumReceivedRevenue } from '@/lib/revenue';
import type { Client, Invoice, Job } from '@/types';
import { HiArrowLeft, HiPhone, HiMail, HiLocationMarker, HiAnnotation } from 'react-icons/hi';

const STATUS_COLORS: Record<string, string> = {
  quote: 'bg-admin-accent-warning-light text-admin-accent-warning-hover',
  accepted: 'bg-admin-accent-info-light text-admin-accent-info',
  in_progress: 'bg-admin-accent-primary-light text-admin-accent-primary-dark',
  completed: 'bg-admin-accent-success-light text-admin-accent-success-hover',
  invoiced: 'bg-admin-accent-warning-light text-admin-accent-warning-hover',
  paid: 'bg-admin-accent-success-light text-admin-accent-success-hover',
  cancelled: 'bg-admin-surface-2 text-admin-text-secondary',
};

const STATUS_LABELS: Record<string, string> = {
  quote: 'Quote',
  accepted: 'Accepted',
  in_progress: 'In Progress',
  completed: 'Completed',
  invoiced: 'Invoiced',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

export default function ClientDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    // Only this client's invoices are read, not every invoice in the business.
    Promise.all([getClient(id), getJobsByClientId(id)])
      .then(async ([c, j]) => {
        setClient(c);
        setJobs(j);
        setInvoices(await getInvoicesForJobs(j.map((job) => job.id)));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const TTD_USD = Number(process.env.NEXT_PUBLIC_TTD_USD_RATE ?? '6.78');
  const totalRevenue = sumReceivedRevenue(invoices);
  const unpaidInvoiced = invoicedUnpaidTTD(invoices);
  const pipeline = jobs.filter((j) => ['accepted', 'in_progress', 'completed', 'invoiced'].includes(j.status)).reduce((s, j) => s + j.totalAmountTTD, 0);
  const acceptedPlusJobs = jobs.filter((j) => ['accepted', 'in_progress', 'completed', 'invoiced', 'paid'].includes(j.status));

  return (
    <AdminShell title={client?.name ?? 'Client'}>
      <div className='p-6 space-y-6'>
        <Link href='/admin/clients' className='inline-flex items-center gap-1.5 text-sm text-admin-text-secondary hover:text-admin-text-primary transition-colors'>
          <HiArrowLeft size={14} />
          All Clients
        </Link>

        {loading ? (
          <div className='text-admin-text-secondary text-sm'>Loading…</div>
        ) : !client ? (
          <div className='text-admin-text-secondary text-sm'>Client not found.</div>
        ) : (
          <>
            {/* Profile card */}
            <div className='bg-admin-surface border border-admin-border-subtle rounded-lg p-6 space-y-4'>
              <div className='flex items-start justify-between'>
                <div>
                  <h2 className='text-xl font-semibold text-admin-text-primary'>{client.name}</h2>
                  <p className='text-xs text-admin-text-secondary mt-0.5'>Client since {new Date(client.createdAt).toLocaleDateString('en-TT', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
                <Link href={`/admin/clients`} className='text-sm text-admin-accent-primary hover:text-admin-accent-primary-hover transition-colors'>
                  Edit
                </Link>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm'>
                <div className='flex items-center gap-2 text-admin-text-secondary'>
                  <HiPhone size={14} className='text-admin-accent-primary shrink-0' />
                  <span>{client.phone}</span>
                </div>
                {client.email && (
                  <div className='flex items-center gap-2 text-admin-text-secondary'>
                    <HiMail size={14} className='text-admin-accent-primary shrink-0' />
                    <span>{client.email}</span>
                  </div>
                )}
                {client.address && (
                  <div className='flex items-center gap-2 text-admin-text-secondary'>
                    <HiLocationMarker size={14} className='text-admin-accent-primary shrink-0' />
                    <span>{client.address}</span>
                  </div>
                )}
                {client.notes && (
                  <div className='flex items-start gap-2 text-admin-text-secondary col-span-full'>
                    <HiAnnotation size={14} className='text-admin-accent-primary shrink-0 mt-0.5' />
                    <span>{client.notes}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
              {[
                { label: 'Total Jobs', value: acceptedPlusJobs.length },
                { label: 'Revenue (TTD)', value: `$${totalRevenue.toLocaleString('en-TT', { minimumFractionDigits: 2 })}` },
                { label: 'Invoiced, not yet paid', value: `$${unpaidInvoiced.toLocaleString('en-TT', { minimumFractionDigits: 2 })}` },
                { label: 'Pipeline (TTD)', value: `$${pipeline.toLocaleString('en-TT', { minimumFractionDigits: 2 })}` },
              ].map((s) => (
                <div key={s.label} className='bg-admin-surface border border-admin-border-subtle rounded-lg p-4'>
                  <p className='text-xs text-admin-text-secondary uppercase tracking-wider mb-1'>{s.label}</p>
                  <p className='text-xl font-semibold text-admin-text-primary'>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Jobs table */}
            <div>
              <h3 className='text-sm font-semibold text-admin-text-primary mb-3'>Job History</h3>
              {jobs.length === 0 ? (
                <p className='text-sm text-admin-text-secondary'>No jobs linked to this client.</p>
              ) : (
                <div className='overflow-x-auto rounded-lg border border-admin-border-subtle'>
                  <table className='w-full text-sm'>
                    <thead>
                      <tr className='border-b border-admin-border-subtle bg-admin-surface-2 text-admin-text-secondary text-xs uppercase tracking-wider'>
                        <th className='text-left px-4 py-3'>Job #</th>
                        <th className='text-left px-4 py-3'>Title</th>
                        <th className='text-left px-4 py-3'>Status</th>
                        <th className='text-right px-4 py-3'>Total (TTD)</th>
                        <th className='text-right px-4 py-3'>Total (USD)</th>
                        <th className='text-left px-4 py-3'>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((j) => (
                        <tr key={j.id} className='border-b border-admin-border-subtle/50 hover:bg-admin-surface-hover transition-colors'>
                          <td className='px-4 py-3 text-admin-text-secondary font-mono text-xs'>{j.jobNumber}</td>
                          <td className='px-4 py-3 text-admin-text-primary font-medium'>
                            <Link href='/admin/jobs' className='hover:text-admin-accent-primary transition-colors'>
                              {j.title}
                            </Link>
                          </td>
                          <td className='px-4 py-3'>
                            <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_COLORS[j.status] ?? 'bg-admin-surface-2 text-admin-text-secondary'}`}>{STATUS_LABELS[j.status] ?? j.status}</span>
                          </td>
                          <td className='px-4 py-3 text-right text-admin-text-primary'>${j.totalAmountTTD.toLocaleString('en-TT', { minimumFractionDigits: 2 })}</td>
                          <td className='px-4 py-3 text-right text-admin-text-secondary'>${(j.totalAmountTTD / TTD_USD).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                          <td className='px-4 py-3 text-admin-text-secondary text-xs'>{new Date(j.createdAt).toLocaleDateString('en-TT')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
