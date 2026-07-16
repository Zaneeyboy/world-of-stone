import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { createElement, type ReactElement } from 'react';
import type { DocumentProps } from '@react-pdf/renderer';
import { adminDb } from '@/lib/firebaseAdmin';
import { buildPocketCardQrDataUrl } from '@/lib/pdfQr';
import { QuotePDF } from '@/lib/quotePdf';
import type { Job } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ jobId: string }>;
}

function tsToMs(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapAdminJob(id: string, data: Record<string, unknown>): Job {
  return {
    ...(data as Omit<Job, 'id' | 'createdAt' | 'updatedAt'>),
    id,
    createdAt: tsToMs(data.createdAt),
    updatedAt: tsToMs(data.updatedAt),
    invoicedAt: data.invoicedAt ? tsToMs(data.invoicedAt) : undefined,
    paymentDueDate: data.paymentDueDate ? tsToMs(data.paymentDueDate) : undefined,
    lineItems: Array.isArray(data.lineItems) ? (data.lineItems as Job['lineItems']) : [],
  };
}

async function getJobByTokenAdmin(id: string, token: string): Promise<Job | null> {
  const snap = await adminDb.collection('jobs').doc(id).get();
  if (!snap.exists) return null;
  const job = mapAdminJob(snap.id, snap.data() as Record<string, unknown>);
  if (job.accessToken !== token) return null;
  return job;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { jobId } = await params;
  const token = request.nextUrl.searchParams.get('token');

  if (!token) {
    return new NextResponse('Missing token', { status: 401 });
  }

  let job;
  try {
    job = await getJobByTokenAdmin(jobId, token);
  } catch (err) {
    console.error('Quote token lookup failed:', err);
    return new NextResponse('Server error', { status: 500 });
  }

  if (!job) {
    return new NextResponse('Quote not found', { status: 404 });
  }

  try {
    const qrCodeDataUrl = await buildPocketCardQrDataUrl();
    const buffer = await renderToBuffer(createElement(QuotePDF, { job, qrCodeDataUrl }) as ReactElement<DocumentProps>);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${job.jobNumber}.pdf"`,
        'Content-Length': buffer.byteLength.toString(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('PDF render error:', err);
    return new NextResponse('Failed to generate PDF', { status: 500 });
  }
}
