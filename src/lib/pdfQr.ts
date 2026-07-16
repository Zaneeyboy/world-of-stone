const DEFAULT_QR_SIZE = 96;

export function getPocketCardUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_POCKETCARD_URL?.trim();
  return value ? value : null;
}

export async function buildPocketCardQrDataUrl(): Promise<string | null> {
  const pocketCardUrl = getPocketCardUrl();

  if (!pocketCardUrl) {
    return null;
  }

  try {
    const QRCode = await import('qrcode');
    return await QRCode.toDataURL(pocketCardUrl, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: DEFAULT_QR_SIZE,
      color: {
        dark: '#111827',
        light: '#ffffff',
      },
    });
  } catch (error) {
    console.error('Failed to generate PocketCard QR code:', error);
    return null;
  }
}
