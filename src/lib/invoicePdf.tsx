import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import type { Job, JobLineItem, ServiceType, Invoice, InvoiceLineItem } from '@/types';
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

function formatPricingDetails(item: JobLineItem | InvoiceLineItem): string | null {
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
  return SERVICE_LABELS[serviceType].toUpperCase();
}

function fmtDate(ms: number) {
  return new Date(ms).toLocaleDateString('en-TT', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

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
    position: 'relative',
  },
  watermark: {
    position: 'absolute',
    top: '45%',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 72,
    fontFamily: 'Helvetica-Bold',
    color: '#f3f4f6',
    transform: 'rotate(-25deg)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 10,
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
  refCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 8,
    width: 210,
  },
  refLabel: {
    fontSize: 8,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  refClient: {
    fontSize: 10,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
    marginTop: 4,
  },
  refNumber: {
    fontSize: 12,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
    marginTop: 4,
  },
  refDate: {
    fontSize: 9,
    color: '#4b5563',
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 14,
  },
  infoBlock: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 8,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
    fontFamily: 'Helvetica-Bold',
  },
  infoValue: {
    fontSize: 9,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
  },
  infoSub: {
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
  cellAmount: {
    fontSize: 9,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
  cellSubAmount: {
    fontSize: 8,
    color: '#6b7280',
    textAlign: 'right',
    marginTop: 2,
  },
  totalsBlock: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 230,
    marginBottom: 3,
  },
  totalLabel: {
    fontSize: 9,
    color: '#6b7280',
  },
  totalValue: {
    fontSize: 14,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
  },
  totalValueAccent: {
    fontSize: 15,
    color: '#b5892d',
    fontFamily: 'Helvetica-Bold',
  },
  sectionCard: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 10,
  },
  sectionLabel: {
    fontSize: 8,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
    fontFamily: 'Helvetica-Bold',
  },
  sectionText: {
    fontSize: 9,
    color: '#374151',
    lineHeight: 1.35,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  paymentMeta: {
    fontSize: 8,
    color: '#6b7280',
    marginTop: 1,
  },
  paymentAmount: {
    fontSize: 9,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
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

function JobInvoiceLineItemRow({ item }: { item: JobLineItem }) {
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

function InvoiceLineItemRow({ item }: { item: InvoiceLineItem }) {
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
        <Text style={styles.cellText}>{pricingDetail || `${item.quantity} x ${fmtMoneyTTD(item.unitPrice)}/unit`}</Text>
      </View>
      <View style={styles.colAmount}>
        <Text style={styles.cellAmount}>{fmtMoneyTTD(item.lineTotal)}</Text>
        <Text style={styles.cellSubAmount}>~ {fmtMoneyUSD(item.lineTotal)}</Text>
      </View>
    </View>
  );
}

interface InvoicePDFProps {
  job: Job;
  qrCodeDataUrl?: string | null;
}

export function InvoicePDF({ job, qrCodeDataUrl }: InvoicePDFProps) {
  const totals = calculateJobTotals(job);
  const vatRate = totals.vatPercent;
  const subtotalBeforeDiscount = totals.subtotalBeforeDiscountTTD;
  const discountAmount = totals.discountAmountTTD;
  const subtotal = totals.subtotalAfterDiscountTTD;
  const vatAmount = totals.vatAmountTTD;
  const total = totals.totalTTD;
  const createdDate = fmtDate(job.createdAt);
  const dueDate = job.paymentDueDate ? fmtDate(job.paymentDueDate) : null;

  return (
    <Document title={`${job.invoiceNumber ?? 'Invoice'} — ${job.clientName}`} author={COMPANY_NAME}>
      <Page size='A4' style={styles.page}>
        {job.status === 'paid' && <Text style={styles.watermark}>PAID</Text>}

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

          <View style={styles.refCard}>
            <Text style={styles.refLabel}>Invoice Reference</Text>
            <Text style={styles.refClient}>{job.clientName}</Text>
            <Text style={styles.refNumber}>Invoice Number: {job.invoiceNumber ?? job.jobNumber}</Text>
            <Text style={styles.refDate}>Created: {createdDate}</Text>
            {dueDate ? <Text style={styles.refDate}>Due: {dueDate}</Text> : null}
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>Bill To</Text>
            <Text style={styles.infoValue}>{job.clientName}</Text>
            <Text style={styles.infoSub}>{job.clientPhone}</Text>
            {job.clientEmail ? <Text style={styles.infoSub}>{job.clientEmail}</Text> : null}
            {job.clientAddress ? <Text style={styles.infoSub}>{job.clientAddress}</Text> : null}
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colDesc]}>Description</Text>
          <Text style={[styles.tableHeaderText, styles.colQtyRate]}>Qty / Rate</Text>
          <Text style={[styles.tableHeaderText, styles.colAmount]}>Amount</Text>
        </View>

        {job.lineItems.map((item) => (
          <JobInvoiceLineItemRow key={item.id} item={item} />
        ))}

        <View style={styles.totalsBlock}>
          {discountAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{fmtMoneyTTD(subtotalBeforeDiscount)}</Text>
            </View>
          )}
          {discountAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Promotion Discount</Text>
              <Text style={styles.totalValue}>- {fmtMoneyTTD(discountAmount)}</Text>
            </View>
          )}
          {vatRate > 0 && (
            <>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{discountAmount > 0 ? 'Subtotal After Discount' : 'Subtotal'}</Text>
                <Text style={styles.totalValue}>{fmtMoneyTTD(subtotal)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>VAT ({vatRate}%)</Text>
                <Text style={styles.totalValue}>{fmtMoneyTTD(vatAmount)}</Text>
              </View>
            </>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{fmtMoneyTTD(total)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Paid</Text>
            <Text style={styles.totalValue}>{fmtMoneyTTD(job.amountPaidTTD ?? 0)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Balance Due</Text>
            <Text style={styles.totalValueAccent}>{fmtMoneyTTD(job.balanceRemainingTTD ?? Math.max(0, total - (job.amountPaidTTD ?? 0)))}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>USD Equivalent</Text>
            <Text style={styles.cellText}>~ {fmtMoneyUSD(total)}</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Payment Instructions</Text>
          <Text style={styles.sectionText}>Please make payment by the due date. For payment support or queries, contact us using the details below.</Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <View style={styles.footerLeft}>
              <Text style={styles.footerText}>{`${COMPANY_NAME} | ${COMPANY_WEBSITE}`}</Text>
              <Text style={styles.footerText}>{COMPANY_ADDRESS}</Text>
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

interface InvoiceDocumentProps {
  invoice: Invoice;
  qrCodeDataUrl?: string | null;
}

export function InvoiceDocument({ invoice, qrCodeDataUrl }: InvoiceDocumentProps) {
  const amountPaid = invoice.amountPaidTTD ?? 0;
  const balanceRemaining = invoice.balanceRemainingTTD ?? Math.max(0, invoice.totalTTD - amountPaid);
  const history = [...(invoice.paymentHistory ?? [])].sort((a, b) => a.paidAt - b.paidAt);

  const isPaid = invoice.status === 'paid' || balanceRemaining <= 0;
  const isPartial = !isPaid && amountPaid > 0;

  return (
    <Document title={`${invoice.invoiceNumber} — ${invoice.clientName}`} author={COMPANY_NAME}>
      <Page size='A4' style={styles.page}>
        {isPaid && <Text style={styles.watermark}>PAID</Text>}
        {!isPaid && isPartial && <Text style={styles.watermark}>PARTIAL</Text>}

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

          <View style={styles.refCard}>
            <Text style={styles.refLabel}>Invoice Reference</Text>
            <Text style={styles.refClient}>{invoice.clientName}</Text>
            <Text style={styles.refNumber}>Invoice Number: {invoice.invoiceNumber}</Text>
            <Text style={styles.refDate}>Created: {fmtDate(invoice.createdAt || invoice.issuedAt)}</Text>
            <Text style={styles.refDate}>Due: {fmtDate(invoice.dueAt)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>Bill To</Text>
            <Text style={styles.infoValue}>{invoice.clientName}</Text>
            <Text style={styles.infoSub}>{invoice.clientPhone}</Text>
            {invoice.clientEmail ? <Text style={styles.infoSub}>{invoice.clientEmail}</Text> : null}
            {invoice.clientAddress ? <Text style={styles.infoSub}>{invoice.clientAddress}</Text> : null}
            {invoice.clientVAT ? <Text style={styles.infoSub}>VAT: {invoice.clientVAT}</Text> : null}
          </View>
          <View style={styles.infoBlock}>
            <Text style={styles.infoLabel}>Status</Text>
            <Text style={styles.infoValue}>{invoice.status.toUpperCase()}</Text>
            {invoice.paymentMethod ? <Text style={styles.infoSub}>{invoice.paymentMethod}</Text> : null}
            {invoice.paymentReference ? <Text style={styles.infoSub}>Ref: {invoice.paymentReference}</Text> : null}
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colDesc]}>Description</Text>
          <Text style={[styles.tableHeaderText, styles.colQtyRate]}>Qty / Rate</Text>
          <Text style={[styles.tableHeaderText, styles.colAmount]}>Amount</Text>
        </View>

        {invoice.lineItems.map((item) => (
          <InvoiceLineItemRow key={item.id} item={item} />
        ))}

        <View style={styles.totalsBlock}>
          {invoice.discountAmount && invoice.discountAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{fmtMoneyTTD(invoice.subtotalTTD)}</Text>
            </View>
          )}
          {invoice.taxAmount && invoice.taxAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax/VAT</Text>
              <Text style={styles.totalValue}>{fmtMoneyTTD(invoice.taxAmount)}</Text>
            </View>
          )}
          {invoice.discountAmount && invoice.discountAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Discount</Text>
              <Text style={styles.totalValue}>- {fmtMoneyTTD(invoice.discountAmount)}</Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{fmtMoneyTTD(invoice.totalTTD)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Paid</Text>
            <Text style={styles.totalValue}>{fmtMoneyTTD(amountPaid)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Balance Due</Text>
            <Text style={styles.totalValueAccent}>{fmtMoneyTTD(balanceRemaining)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>USD Equivalent</Text>
            <Text style={styles.cellText}>~ {fmtMoneyUSD(invoice.totalTTD)}</Text>
          </View>
        </View>

        {history.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>Payment History</Text>
            {history.map((payment, index) => (
              <View key={`${payment.paidAt}-${index}`} style={styles.paymentRow}>
                <View>
                  <Text style={styles.sectionText}>{fmtDate(payment.paidAt)}</Text>
                  <Text style={styles.paymentMeta}>
                    {payment.paymentMethod}
                    {payment.paymentReference ? ` • Ref ${payment.paymentReference}` : ''}
                  </Text>
                </View>
                <Text style={styles.paymentAmount}>{fmtMoneyTTD(payment.amountTTD)}</Text>
              </View>
            ))}
          </View>
        )}

        {invoice.paymentTerms ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>Payment Terms</Text>
            <Text style={styles.sectionText}>{invoice.paymentTerms}</Text>
          </View>
        ) : null}

        {invoice.notes ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>Notes</Text>
            <Text style={styles.sectionText}>{invoice.notes}</Text>
          </View>
        ) : null}

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <View style={styles.footerLeft}>
              <Text style={styles.footerText}>{`${COMPANY_NAME} | ${COMPANY_WEBSITE}`}</Text>
              <Text style={styles.footerText}>{COMPANY_ADDRESS}</Text>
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
