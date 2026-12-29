/** Photos narrower than this look soft on a laptop or a big phone held sideways. */
export const GOOD_PHOTO_WIDTH = 1600;
/** Below this a photo is clearly too small for a product or project page. */
export const MIN_PHOTO_WIDTH = 1000;

/**
 * A short note for the admin when a photo is small, or null when it's fine.
 * The upload still goes ahead: the note only helps them pick a better photo.
 */
export function smallPhotoNote(name: string, width: number, height: number): string | null {
  if (!width || !height) return null;
  const longSide = Math.max(width, height);
  if (longSide >= GOOD_PHOTO_WIDTH) return null;
  const size = `${width} × ${height}`;
  if (longSide < MIN_PHOTO_WIDTH) return `${name} is small (${size}) and will look blurry. A photo at least ${GOOD_PHOTO_WIDTH} pixels on the long side looks best.`;
  return `${name} (${size}) is a little small and may look soft on big screens. ${GOOD_PHOTO_WIDTH} pixels on the long side or more looks best.`;
}

/** Reads a picture's size in the browser. Gives 0 × 0 when it can't tell. */
export async function readPhotoSize(file: File): Promise<{ width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return { width: 0, height: 0 };
  }
}
