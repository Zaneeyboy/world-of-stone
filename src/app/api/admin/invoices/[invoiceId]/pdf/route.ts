import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { createElement, type ReactElement } from 'react';
import type { DocumentProps } from '@react-pdf/renderer';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';
import { adminDb } from '@/lib/firebaseAdmin';
import { mapInvoice } from '@/lib/firestoreShared';
import { attachmentHeader } from '@/lib/contentDisposition';
import { buildPocketCardQrDataUrl } from '@/lib/pdfQr';
import { InvoiceDocument } from '@/lib/invoicePdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ invoiceId: string }>;
}

function sanitizeFilenamePart(value: string) {
  return value
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildInvoicePdfFilename(clientName: string, invoiceNumber: string, createdAt: number) {
  const client = sanitizeFilenamePart(clientName || 'Client');
  const number = sanitizeFilenamePart(invoiceNumber || 'Invoice');
  const created = new Date(createdAt || Date.now()).toISOString().slice(0, 10);
  return `${client} - ${number} - ${created}.pdf`;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { invoiceId } = await params;
  const snap = await adminDb.collection('invoices').doc(invoiceId).get();
  const invoice = snap.exists ? mapInvoice(snap.id, snap.data()) : null;

  if (!invoice) {
    return new NextResponse('Invoice not found', { status: 404 });
  }

  try {
    const qrCodeDataUrl = await buildPocketCardQrDataUrl();
    const buffer = await renderToBuffer(createElement(InvoiceDocument, { invoice, qrCodeDataUrl }) as ReactElement<DocumentProps>);
    const fileName = buildInvoicePdfFilename(invoice.clientName, invoice.invoiceNumber, invoice.createdAt || invoice.issuedAt);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': attachmentHeader(fileName),
        'Content-Length': buffer.byteLength.toString(),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Admin invoice PDF render error:', error);
    return new NextResponse('Failed to generate PDF', { status: 500 });
  }
}
