/**
 * The business's contact numbers, read once. The fallback is the number the
 * site has always used; set NEXT_PUBLIC_WHATSAPP_NUMBER to change it.
 */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '18686204109';
export const DIRECT_PHONE_NUMBER = process.env.NEXT_PUBLIC_DIRECT_PHONE_NUMBER ?? WHATSAPP_NUMBER;

/** A wa.me link to the business, with an optional pre-filled message. */
export function whatsappLink(message?: string, number: string = WHATSAPP_NUMBER): string {
  const digits = number.replace(/\D/g, '');
  return message ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : `https://wa.me/${digits}`;
}

/** Digits only, for wa.me and tel: links to a customer. Trinidad numbers without a country code get 1868. */
export function phoneDigits(phone: string | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (digits.length === 7) return `1868${digits}`;
  if (digits.length === 10 && digits.startsWith('868')) return `1${digits}`;
  return digits;
}
