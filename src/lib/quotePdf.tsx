import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import type { Job, JobLineItem, JobStatus, ServiceType } from '@/types';
import { getQuotePaymentTermLabel } from './quoteTerms';
import { calculateJobTotals } from './money';

const COMPANY_NAME = process.env.NEXT_PUBLIC_COMPANY_NAME || 'World of Stone';
const COMPANY_ADDRESS = process.env.NEXT_PUBLIC_COMPANY_ADDRESS || '#106 Bejucal Road, Cunupia, Trinidad and Tobago';
const COMPANY_PHONE = process.env.NEXT_PUBLIC_DIRECT_PHONE_NUMBER || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '+1 (868) 000-0000';
const COMPANY_EMAIL = process.env.NEXT_PUBLIC_COMPANY_EMAIL || 'info@worldofstone.tt';
const COMPANY_WEBSITE = process.env.NEXT_PUBLIC_COMPANY_WEBSITE || 'worldofstone.tt';
const TTD_USD = Number(process.env.NEXT_PUBLIC_TTD_USD_RATE || 6.78);

function fmtMoneyTTD(n: number) {
  return `TTD $${n.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtMoneyUSD(n: number) {
  return `USD $${(n / TTD_USD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPricingDetails(item: JobLineItem): string | null {
  if (item.sqft) {
    const rate = item.pricePerSqFt ?? (item.sqft > 0 ? item.lineTotal / item.sqft : undefined);
    if (rate) {
      return `${item.sqft} sq ft @ ${fmtMoneyTTD(rate)}/sq ft`;
    }
    return `${item.sqft} sq ft`;
  }
  if (item.sheets) {
    const rate = item.pricePerSheet ?? (item.sheets > 0 ? item.lineTotal / item.sheets : undefined);
    if (rate) {
      return `${item.sheets} sheet(s) @ ${fmtMoneyTTD(rate)}/sheet`;
    }
    return `${item.sheets} sheet(s)`;
  }
  if (item.quantity) {
    const rate = item.unitPrice ?? (item.quantity > 0 ? item.lineTotal / item.quantity : undefined);
    if (rate) {
      return `${item.quantity} x ${fmtMoneyTTD(rate)}/unit`;
    }
    return `${item.quantity}`;
  }
  return null;
}

function getServiceText(serviceType?: ServiceType): string {
  if (!serviceType) return 'SERVICE';
  return (SERVICE_LABELS[serviceType] ?? 'Service').toUpperCase();
}

const STATUS_LABELS: Record<JobStatus, string> = {
  quote: 'Quote Pending',
  accepted: 'Accepted',
  in_progress: 'In Progress',
  completed: 'Completed',
  invoiced: 'Invoice Issued',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

const SERVICE_LABELS: Record<ServiceType, string> = {
  kitchen_top: 'Kitchen Top',
  backsplash: 'Backsplash',
  waterfall_edge: 'Waterfall Edge',
  vanity: 'Vanity',
  staircase: 'Staircase',
  wall_cladding: 'Wall Cladding',
  pool_edge: 'Pool Edge',
  fountain: 'Fountain',
  flooring: 'Flooring',
  other: 'Other',
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#ffffff',
    color: '#1f2937',
    fontFamily: 'Helvetica',
    fontSize: 9,
    padding: 34,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  brandTitle: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  brandAccent: {
    color: '#b5892d',
  },
  companyMeta: {
    fontSize: 8,
    color: '#4b5563',
    marginTop: 2,
    lineHeight: 1.4,
  },
  referenceCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 8,
    width: 200,
  },
  referenceLabel: {
    fontSize: 8,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  quoteNumber: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginTop: 4,
  },
  quoteDate: {
    fontSize: 9,
    color: '#4b5563',
    marginTop: 4,
  },
  statusPill: {
    marginTop: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 8,
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontFamily: 'Helvetica-Bold',
  },
  section: {
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 8,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 4,
    fontFamily: 'Helvetica-Bold',
  },
  sectionValue: {
    fontSize: 10,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
  },
  sectionSub: {
    fontSize: 8,
    color: '#4b5563',
    marginTop: 2,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingVertical: 6,
    paddingHorizontal: 7,
    marginBottom: 2,
  },
  tableHeaderText: {
    fontSize: 8,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontFamily: 'Helvetica-Bold',
  },
  tableRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderTopWidth: 0,
    paddingVertical: 7,
    paddingHorizontal: 7,
  },
  colDesc: { flex: 3.1 },
  colQtyRate: { flex: 1.6 },
  colAmount: { flex: 1.2, textAlign: 'right' },
  descMain: {
    fontSize: 9,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
  },
  descSub: {
    fontSize: 8,
    color: '#6b7280',
    marginTop: 2,
  },
  serviceTag: {
    fontSize: 7,
    color: '#4b5563',
    marginTop: 3,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontFamily: 'Helvetica-Bold',
  },
  cellText: {
    fontSize: 9,
    color: '#374151',
  },
  cellSubAmount: {
    fontSize: 8,
    color: '#6b7280',
    textAlign: 'right',
    marginTop: 2,
  },
  cellAmount: {
    fontSize: 9,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
  totalsBlock: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 210,
    marginBottom: 3,
  },
  totalLabel: {
    fontSize: 9,
    color: '#6b7280',
  },
  totalValue: {
    fontSize: 15,
    color: '#b5892d',
    fontFamily: 'Helvetica-Bold',
  },
  termsCard: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 10,
  },
  termsText: {
    fontSize: 9,
    color: '#374151',
    lineHeight: 1.4,
  },
  disclaimer: {
    marginTop: 10,
    fontSize: 8,
    color: '#6b7280',
    lineHeight: 1.35,
  },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 10,
  },
  footerLeft: {
    flex: 1,
  },
  footerText: {
    fontSize: 8,
    color: '#4b5563',
    lineHeight: 1.35,
  },
  qrBlock: {
    alignItems: 'center',
  },
  qrImage: {
    width: 54,
    height: 54,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  qrCaption: {
    marginTop: 4,
    fontSize: 7,
    color: '#6b7280',
  },
});

function QuoteLineItemRow({ item }: { item: JobLineItem }) {
  const pricingDetail = formatPricingDetails(item);
  return (
    <View style={styles.tableRow}>
      <View style={styles.colDesc}>
        <Text style={styles.descMain}>{item.description}</Text>
        {item.materialName ? <Text style={styles.descSub}>{item.materialName}</Text> : null}
        {item.notes ? <Text style={styles.descSub}>{item.notes}</Text> : null}
        <Text style={styles.serviceTag}>{getServiceText(item.serviceType)}</Text>
      </View>
      <View style={styles.colQtyRate}>
        <Text style={styles.cellText}>{pricingDetail || '-'}</Text>
      </View>
      <View style={styles.colAmount}>
        <Text style={styles.cellAmount}>{fmtMoneyTTD(item.lineTotal)}</Text>
        <Text style={styles.cellSubAmount}>~ {fmtMoneyUSD(item.lineTotal)}</Text>
      </View>
    </View>
  );
}

interface QuotePDFProps {
  job: Job;
  qrCodeDataUrl?: string | null;
}

export function QuotePDF({ job, qrCodeDataUrl }: QuotePDFProps) {
  const dateStr = new Date(job.createdAt).toLocaleDateString('en-TT', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const paymentTerms = getQuotePaymentTermLabel(job.paymentTerms);
  const totals = calculateJobTotals(job);
  const subtotalBeforeDiscount = totals.subtotalBeforeDiscountTTD;
  const discountAmount = totals.discountAmountTTD;

  return (
    <Document title={`${job.jobNumber} — ${job.clientName}`} author={COMPANY_NAME}>
      <Page size='A4' style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>
              World <Text style={styles.brandAccent}>of Stone</Text>
            </Text>
            <Text style={styles.companyMeta}>{COMPANY_NAME}</Text>
            <Text style={styles.companyMeta}>{COMPANY_ADDRESS}</Text>
            <Text style={styles.companyMeta}>{COMPANY_PHONE}</Text>
            <Text style={styles.companyMeta}>{COMPANY_EMAIL}</Text>
          </View>

          <View style={styles.referenceCard}>
            <Text style={styles.referenceLabel}>Quote Reference</Text>
            <Text style={styles.quoteNumber}>Quote Number: {job.jobNumber}</Text>
            <Text style={styles.quoteDate}>Created: {dateStr}</Text>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{STATUS_LABELS[job.status]}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Prepared For</Text>
          <Text style={styles.sectionValue}>{job.clientName}</Text>
          <Text style={styles.sectionSub}>{job.clientPhone}</Text>
          {job.clientEmail ? <Text style={styles.sectionSub}>{job.clientEmail}</Text> : null}
          {job.clientAddress ? <Text style={styles.sectionSub}>{job.clientAddress}</Text> : null}
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colDesc]}>Description</Text>
          <Text style={[styles.tableHeaderText, styles.colQtyRate]}>Qty / Rate</Text>
          <Text style={[styles.tableHeaderText, styles.colAmount]}>Amount</Text>
        </View>

        {job.lineItems.map((item) => (
          <QuoteLineItemRow key={item.id} item={item} />
        ))}

        <View style={styles.totalsBlock}>
          {discountAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.cellText}>{fmtMoneyTTD(subtotalBeforeDiscount)}</Text>
            </View>
          )}
          {discountAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Promotion Discount</Text>
              <Text style={styles.cellText}>- {fmtMoneyTTD(discountAmount)}</Text>
            </View>
          )}
          {totals.vatPercent > 0 && (
            <>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{discountAmount > 0 ? 'Subtotal After Discount' : 'Subtotal'}</Text>
                <Text style={styles.cellText}>{fmtMoneyTTD(totals.subtotalAfterDiscountTTD)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>VAT ({totals.vatPercent}%)</Text>
                <Text style={styles.cellText}>{fmtMoneyTTD(totals.vatAmountTTD)}</Text>
              </View>
            </>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Quote Total</Text>
            <Text style={styles.totalValue}>{fmtMoneyTTD(totals.totalTTD)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>USD Equivalent</Text>
            <Text style={styles.cellText}>~ {fmtMoneyUSD(totals.totalTTD)}</Text>
          </View>
        </View>

        <View style={styles.termsCard}>
          <Text style={styles.sectionLabel}>Payment Terms</Text>
          <Text style={styles.termsText}>{paymentTerms}</Text>
        </View>

        <Text style={styles.disclaimer}>This quote is valid for 30 days from the date of issue and is subject to final site verification and measurements where applicable.</Text>

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <View style={styles.footerLeft}>
              <Text style={styles.footerText}>{`${COMPANY_NAME} | ${COMPANY_WEBSITE}`}</Text>
              <Text style={styles.footerText}>{`${COMPANY_ADDRESS}`}</Text>
              <Text style={styles.footerText}>{`${COMPANY_PHONE} | ${COMPANY_EMAIL}`}</Text>
            </View>
            {qrCodeDataUrl ? (
              <View style={styles.qrBlock}>
                <Image src={qrCodeDataUrl} style={styles.qrImage} />
                <Text style={styles.qrCaption}>Scan to view our PocketCard</Text>
              </View>
            ) : null}
          </View>
        </View>
      </Page>
    </Document>
  );
}
