import type { Lead, LeadStatus, Product } from '@/types';

/** One line of a draft quote made from a lead. Prices come only from the product record. */
export interface LeadQuoteLine {
  materialId: string;
  materialName: string;
  sqft: number | null;
  pricePerSqFt: number | null;
}

export interface LeadQuoteDraft {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  title: string;
  notes: string;
  lines: LeadQuoteLine[];
}

/** Reads the "Area: about N sq ft" line that the quick quote form writes into a lead's notes. */
export function areaFromLeadNotes(notes?: string): number | null {
  if (!notes) return null;
  const match = notes.match(/Area:\s*(?:about\s*)?([\d.,]+)\s*sq\s*ft/i);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Builds the starting point of a quote from a lead. Each stone the lead asked about
 * becomes a line, priced from the product's own price per sq ft when one is set.
 * Nothing is invented: a stone with no rate keeps an empty price for the admin to fill in.
 */
export function leadToQuoteDraft(lead: Lead, products: Product[]): LeadQuoteDraft {
  const area = areaFromLeadNotes(lead.notes);
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines: LeadQuoteLine[] = [];
  for (const id of lead.productIds ?? []) {
    const product = byId.get(id);
    if (!product) continue;
    const rate = typeof product.pricePerSqFt === 'number' && product.pricePerSqFt > 0 ? product.pricePerSqFt : null;
    lines.push({
      materialId: product.id,
      materialName: product.name,
      // Only the first stone takes the area, so two stones for one kitchen are not both counted.
      sqft: lines.length === 0 ? area : null,
      pricePerSqFt: rate,
    });
  }
  return {
    clientName: lead.clientName ?? '',
    clientPhone: lead.clientPhone ?? '',
    clientEmail: lead.clientEmail ?? '',
    clientAddress: lead.clientAddress ?? '',
    title: lead.clientName ? `Quote for ${lead.clientName}` : 'New quote',
    notes: lead.notes ?? '',
    lines,
  };
}

/** The lead changes to save once a quote made from it exists. A won or lost lead keeps its status. */
export function leadAfterQuote(lead: Pick<Lead, 'status' | 'linkedJobIds'>, jobId: string, now = Date.now()): { status: LeadStatus; linkedJobIds: string[]; lastContactedAt: number } {
  const linked = Array.from(new Set([...(lead.linkedJobIds ?? []), jobId]));
  const status: LeadStatus = lead.status === 'won' || lead.status === 'lost' ? lead.status : 'quoted';
  return { status, linkedJobIds: linked, lastContactedAt: now };
}
