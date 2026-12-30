import type { Metadata } from 'next';
import { getCustomerInvoiceByToken, getJobByToken } from '@/lib/publicData';
import { calculateJobTotals } from '@/lib/money';
import { customerInvoiceFigures } from '@/lib/jobBilling';
import { CONTACT_EMAIL } from '@/lib/seo/config';
import WhatsAppButton from '@/components/WhatsAppButton';
import { HiDownload, HiCheckCircle, HiClock, HiExclamationCircle } from 'react-icons/hi';

interface PageProps {
  params: Promise<{ jobId: string }>;
  searchParams: Promise<{ token?: string }>;
}

export const metadata: Metadata = { title: 'Invoice', robots: { index: false, follow: false } };

function fmtTTD(n: number) {
  return n.toLocaleString('en-TT', { minimumFractionDigits: 2 });
}

function fmtDate(ms: number) {
  return new Date(ms).toLocaleDateString('en-TT', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default async function InvoicePage({ params, searchParams }: PageProps) {
  const { jobId } = await params;
  const { token } = await searchParams;
  const found = token ? await getJobByToken(jobId, token) : null;
  const view = token ? await getCustomerInvoiceByToken(jobId, token) : null;
  const job = view?.job ?? null;
  const invoice = view?.invoice ?? null;
  const error = !token ? 'Invalid link — missing access token.' : !found ? 'Invoice not found or access link is invalid.' : !job ? 'No invoice has been generated for this job yet.' : null;
  const pdfUrl = job && token ? `/api/invoice/${encodeURIComponent(jobId)}/pdf?token=${encodeURIComponent(token)}` : null;
  const jobTotals = job && !invoice ? calculateJobTotals(job) : null;
  const figures = invoice
    ? customerInvoiceFigures(invoice)
    : jobTotals
      ? {
          subtotalTTD: jobTotals.subtotalBeforeDiscountTTD,
          discountAmountTTD: jobTotals.discountAmountTTD,
          vatAmountTTD: jobTotals.vatAmountTTD,
          totalTTD: jobTotals.totalTTD,
          amountPaidTTD: job?.amountPaidTTD ?? 0,
          balanceDueTTD: job?.balanceRemainingTTD ?? jobTotals.totalTTD,
        }
      : null;
  const lineItems = invoice?.lineItems ?? job?.lineItems ?? [];
  const isPaid = (invoice?.status === 'paid' || job?.status === 'paid' || (figures?.balanceDueTTD ?? 1) <= 0) && Boolean(figures);

  return (
    <div className='min-h-screen bg-background text-foreground'>
      {/* Top bar */}
      <header className='border-b border-border'>
        <div className='max-w-2xl mx-auto px-6 h-16 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <span className='w-7 h-7 rounded bg-gold flex items-center justify-center text-background font-bold text-xs font-display'>W</span>
            <span className='font-display font-semibold text-sm'>World of Stone</span>
          </div>
          {pdfUrl && (
            <a
              href={pdfUrl}
              download
              className='flex items-center gap-2 px-4 py-2 border border-gold text-gold text-xs font-semibold uppercase tracking-wider hover:bg-gold hover:text-background transition-colors'
            >
              <HiDownload size={14} />
              Download PDF
            </a>
          )}
        </div>
      </header>

      <main id='main-content' tabIndex={-1} className='max-w-2xl mx-auto px-6 py-12 focus:outline-none'>
        {error && (
          <div className='flex flex-col items-center py-24 text-center gap-4'>
            <HiExclamationCircle size={40} className='text-foreground-muted' />
            <p className='text-foreground-muted'>{error}</p>
          </div>
        )}

        {job && figures && (
          <div className='space-y-8'>
            {/* Status banner */}
            <div className={`flex items-center gap-3 px-5 py-3 border ${isPaid ? 'border-emerald-800 bg-emerald-950/30' : 'border-gold/40 bg-gold/5'}`}>
              {isPaid ? <HiCheckCircle size={18} className='text-emerald-400 flex-shrink-0' /> : <HiClock size={18} className='text-gold flex-shrink-0' />}
              <div>
                <p className='text-sm font-semibold'>{isPaid ? 'Payment Received' : figures.amountPaidTTD > 0 ? 'Part payment received' : 'Awaiting Payment'}</p>
                {(invoice?.dueAt ?? job.paymentDueDate) && !isPaid && (
                  <p className='text-xs text-foreground-muted mt-0.5'>
                    Due by {fmtDate(invoice?.dueAt ?? job.paymentDueDate!)}
                    {job.paymentTermsDays ? ` · Net ${job.paymentTermsDays}` : ''}
                  </p>
                )}
                {(invoice?.paidAt ?? job.paidAt) && isPaid && <p className='text-xs text-foreground-muted mt-0.5'>Paid on {fmtDate(invoice?.paidAt ?? job.paidAt!)}</p>}
              </div>
            </div>

            {/* Invoice header */}
            <div className='flex items-start justify-between pb-6 border-b border-border'>
              <div>
                <p className='text-xs text-foreground-muted uppercase tracking-widest mb-1'>Invoice</p>
                <p className='font-display text-2xl font-semibold text-gold'>{invoice?.invoiceNumber ?? job.invoiceNumber}</p>
                <p className='text-sm text-foreground-muted mt-1'>Issued {fmtDate(invoice?.issuedAt ?? job.invoicedAt ?? job.createdAt)}</p>
              </div>
              {pdfUrl && (
                <a href={pdfUrl} download className='flex items-center gap-2 px-3 py-1.5 border border-border hover:border-gold text-foreground-muted hover:text-gold text-xs transition-colors'>
                  <HiDownload size={13} />
                  PDF
                </a>
              )}
            </div>

            {/* Bill to */}
            <div className='grid grid-cols-2 gap-8'>
              <div>
                <p className='text-[10px] text-gold uppercase tracking-widest font-semibold mb-2'>Bill To</p>
                <p className='font-semibold'>{invoice?.clientName ?? job.clientName}</p>
                <p className='text-sm text-foreground-muted'>{invoice?.clientPhone ?? job.clientPhone}</p>
                {(invoice?.clientEmail ?? job.clientEmail) && <p className='text-sm text-foreground-muted'>{invoice?.clientEmail ?? job.clientEmail}</p>}
                {(invoice?.clientAddress ?? job.clientAddress) && <p className='text-sm text-foreground-muted'>{invoice?.clientAddress ?? job.clientAddress}</p>}
              </div>
              <div>
                <p className='text-[10px] text-gold uppercase tracking-widest font-semibold mb-2'>Project</p>
                <p className='font-semibold'>{job.title}</p>
                <p className='text-sm text-foreground-muted'>Ref: {job.jobNumber}</p>
              </div>
            </div>

            {/* Line items */}
            <div>
              <div className='grid grid-cols-[1fr_auto] border-b border-border pb-2 mb-2'>
                <p className='text-[10px] text-foreground-muted uppercase tracking-wider font-semibold'>Description</p>
                <p className='text-[10px] text-foreground-muted uppercase tracking-wider font-semibold text-right'>Amount (TTD)</p>
              </div>
              {lineItems.map((item) => (
                <div key={item.id} className='grid grid-cols-[1fr_auto] py-3 border-b border-border/50'>
                  <div>
                    <p className='text-sm font-semibold'>{item.description}</p>
                    {item.materialName && <p className='text-xs text-foreground-muted mt-0.5'>{item.materialName}</p>}
                    {item.notes && <p className='text-xs text-foreground-muted'>{item.notes}</p>}
                  </div>
                  <p className='text-sm font-semibold text-right self-start'>{fmtTTD(item.lineTotal)}</p>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className='flex flex-col items-end gap-2'>
              {(figures.discountAmountTTD > 0 || figures.vatAmountTTD > 0) && (
                <div className='flex justify-between w-64'>
                  <p className='text-sm text-foreground-muted'>Subtotal</p>
                  <p className='text-sm'>TTD {fmtTTD(figures.subtotalTTD)}</p>
                </div>
              )}
              {figures.discountAmountTTD > 0 && (
                <div className='flex justify-between w-64'>
                  <p className='text-sm text-foreground-muted'>Discount</p>
                  <p className='text-sm'>TTD {fmtTTD(figures.discountAmountTTD)}</p>
                </div>
              )}
              {figures.vatAmountTTD > 0 && (
                <div className='flex justify-between w-64'>
                  <p className='text-sm text-foreground-muted'>VAT</p>
                  <p className='text-sm'>TTD {fmtTTD(figures.vatAmountTTD)}</p>
                </div>
              )}
              <div className='flex justify-between w-64 pt-2 border-t border-gold/30'>
                <p className='text-sm text-foreground-muted'>Total</p>
                <p className='text-sm'>TTD {fmtTTD(figures.totalTTD)}</p>
              </div>
              <div className='flex justify-between w-64'>
                <p className='text-sm text-foreground-muted'>Paid</p>
                <p className='text-sm'>TTD {fmtTTD(figures.amountPaidTTD)}</p>
              </div>
              <div className='flex justify-between w-64'>
                <p className='text-sm text-foreground-muted'>Balance Due</p>
                <p className='text-lg font-semibold text-gold'>TTD {fmtTTD(figures.balanceDueTTD)}</p>
              </div>
            </div>

            {/* Notes */}
            {(invoice?.notes ?? job.notes) && (
              <div className='p-4 border border-border'>
                <p className='text-[10px] text-gold uppercase tracking-widest font-semibold mb-2'>Notes</p>
                <p className='text-sm text-foreground-muted whitespace-pre-line'>{invoice?.notes ?? job.notes}</p>
              </div>
            )}

            {/* Payment instructions */}
            <div className='p-4 border border-gold/30'>
              <p className='text-[10px] text-gold uppercase tracking-widest font-semibold mb-2'>Payment Instructions</p>
              <p className='text-sm text-foreground-muted'>
                Please make payment within the specified due date. Bank transfer details will be provided upon request. Contact us on WhatsApp{CONTACT_EMAIL && ` or at ${CONTACT_EMAIL}`} for any queries.
              </p>
            </div>
          </div>
        )}
      </main>
      <div className='print:hidden'>
        <WhatsAppButton variant='floating' message={job?.jobNumber ? `Hi World of Stone, I have a question about invoice ${job.jobNumber}.` : 'Hi World of Stone, I have a question about my invoice.'} />
      </div>
    </div>
  );
}
