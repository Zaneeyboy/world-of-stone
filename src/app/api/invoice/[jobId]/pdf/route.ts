import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { createElement, type ReactElement } from 'react';
import type { DocumentProps } from '@react-pdf/renderer';
import { getCustomerInvoiceByToken } from '@/lib/publicData';
import { buildPocketCardQrDataUrl } from '@/lib/pdfQr';
import { InvoiceDocument, InvoicePDF } from '@/lib/invoicePdf';
import { attachmentHeader } from '@/lib/contentDisposition';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ jobId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { jobId } = await params;
  const token = request.nextUrl.searchParams.get('token');

  if (!token) {
    return new NextResponse('Missing token', { status: 401 });
  }

  let view;
  try {
    view = await getCustomerInvoiceByToken(jobId, token);
  } catch (err) {
    console.error('Invoice token lookup failed:', err);
    return new NextResponse('Server error', { status: 500 });
  }

  if (!view) {
    return new NextResponse('Not found', { status: 404 });
  }

  const job = view.job;
  const invoice = view.invoice;

  if (!job.invoiceNumber && !invoice?.invoiceNumber) {
    return new NextResponse('No invoice generated for this job', { status: 400 });
  }

  try {
    const qrCodeDataUrl = await buildPocketCardQrDataUrl();
    const buffer = invoice
      ? await renderToBuffer(createElement(InvoiceDocument, { invoice, qrCodeDataUrl }) as ReactElement<DocumentProps>)
      : await renderToBuffer(createElement(InvoicePDF, { job, qrCodeDataUrl }) as ReactElement<DocumentProps>);
    const fileName = `${invoice?.invoiceNumber ?? job.invoiceNumber}-${(invoice?.clientName ?? job.clientName).replace(/\s+/g, '-')}.pdf`;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': attachmentHeader(fileName),
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new NextResponse('PDF generation failed', { status: 500 });
  }
}
