/**
 * Sends a PDF from a phone: the share sheet (WhatsApp, email, Drive…) with the file
 * attached where the phone allows it, and otherwise a download plus a WhatsApp chat
 * with the message ready to send.
 */

/** wa.me wants the number with its country code and no symbols. Trinidad numbers are often typed as 7 digits. */
export function whatsappNumber(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length === 7) return `1868${digits}`;
  if (digits.length === 10 && digits.startsWith('868')) return `1${digits}`;
  return digits;
}

/** A WhatsApp chat link with the message filled in. With no number, WhatsApp asks who to send it to. */
export function whatsappChatLink(phone: string, message: string): string {
  const number = whatsappNumber(phone);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function quoteShareMessage(name: string, number: string, link: string): string {
  const first = (name || '').trim().split(/\s+/)[0];
  return [`Hi${first ? ` ${first}` : ''}, here is your quote${number ? ` ${number}` : ''} from World of Stone.`, link ? `You can also view it here: ${link}` : null].filter(Boolean).join('\n');
}

export function invoiceShareMessage(name: string, number: string): string {
  const first = (name || '').trim().split(/\s+/)[0];
  return `Hi${first ? ` ${first}` : ''}, here is your invoice${number ? ` ${number}` : ''} from World of Stone.`;
}

export type ShareOutcome = 'shared' | 'cancelled' | 'whatsapp';

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Opens the phone's share sheet with the PDF. Where files can't be shared (most desktop
 * browsers), downloads the PDF and opens WhatsApp with the message, so it can be attached there.
 */
export async function sharePdf(blob: Blob, filename: string, opts: { phone: string; message: string; title: string }): Promise<ShareOutcome> {
  const file = new File([blob], filename, { type: 'application/pdf' });
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: opts.title, text: opts.message });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // Some phones refuse the file at the last step; fall through to WhatsApp.
    }
  }
  download(blob, filename);
  window.open(whatsappChatLink(opts.phone, opts.message), '_blank', 'noopener,noreferrer');
  return 'whatsapp';
}
