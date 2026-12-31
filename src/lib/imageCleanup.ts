/**
 * Image Cleanup System for Cloudflare
 *
 * Handles:
 * - Extracting Cloudflare Image IDs from URLs
 * - Uploading staged images from the admin editor
 *
 * Deleting orphaned images and logging failures happens on the server, in
 * src/lib/server/imageCleanupServer.ts.
 */

/**
 * Extract Cloudflare Image ID from a Cloudflare Images URL
 *
 * URL format: https://imagedelivery.net/{accountHash}/{imageId}/{variantName}
 * Example: https://imagedelivery.net/abc123/img-001/public
 * Returns: "img-001"
 */
export function extractCloudflareImageId(imageUrl: string): string | null {
  try {
    const url = new URL(imageUrl);
    const parts = url.pathname.split('/').filter((p) => p.length > 0);
    // parts = ['abc123', 'img-001', 'public']
    // We want the middle part (image ID)
    if (parts.length >= 2) {
      return parts[1];
    }
  } catch (err) {
    console.warn(`Failed to parse image URL: ${imageUrl}`, err);
  }
  return null;
}

/**
 * Delete a single image from Cloudflare
 *
 * Requires:
 * - CLOUDFLARE_ACCOUNT_ID (env var)
 * - CLOUDFLARE_API_TOKEN (env var)
 */
export async function deleteCloudflareImage(imageId: string): Promise<void> {
  // Client-side calls cannot access server secrets; use internal API route.
  if (typeof window !== 'undefined') {
    const { getFirebaseAuthHeaders } = await import('@/lib/clientAuthHeaders');
    const headers = await getFirebaseAuthHeaders();
    const response = await fetch(`/api/upload?id=${encodeURIComponent(imageId)}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Cloudflare delete via API failed (${response.status}): ${errorBody}`);
    }
    return;
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    throw new Error('Missing Cloudflare credentials: CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/${imageId}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Cloudflare delete failed (${response.status}): ${errorBody}`);
  }
}

/**
 * Compare old and new image arrays, return URLs that were removed
 */
export function getOrphanedImageUrls(oldImages: string[], newImages: string[]): string[] {
  return oldImages.filter((url) => !newImages.includes(url));
}

/**
 * Upload staged images (data URLs or files) to Cloudflare
 * Staged images are new images that haven't been uploaded yet
 * Returns array of committed Cloudflare URLs
 *
 * Mixed input: some may already be Cloudflare URLs (committed), others are data URLs or Files (staged)
 */
export async function uploadStagedImages(stagedImages: (string | File)[]): Promise<string[]> {
  const results: string[] = [];
  const accountHash = process.env.NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_HASH ?? '';

  for (const item of stagedImages) {
    try {
      // Skip if already a Cloudflare URL (committed image)
      if (typeof item === 'string' && item.includes('imagedelivery.net')) {
        results.push(item);
        continue;
      }

      // If it's a data URL or file, upload it
      let file: File;
      if (typeof item === 'string') {
        // Data URL - convert to File
        const response = await fetch(item);
        const blob = await response.blob();
        file = new File([blob], 'image.jpg', { type: 'image/jpeg' });
      } else {
        // Already a File object
        file = item;
      }

      // Get upload URL from API
      const { getFirebaseAuthHeaders } = await import('@/lib/clientAuthHeaders');
      const headers = await getFirebaseAuthHeaders();
      const uploadRes = await fetch('/api/upload', { method: 'POST', headers });
      if (!uploadRes.ok) throw new Error('Failed to get Cloudflare upload URL');
      const { uploadURL, id } = (await uploadRes.json()) as { uploadURL: string; id: string };

      // Upload file to Cloudflare
      const form = new FormData();
      form.append('file', file);
      const cfRes = await fetch(uploadURL, { method: 'POST', body: form });
      if (!cfRes.ok) throw new Error('Cloudflare upload failed');

      // Build delivery URL
      const deliveryUrl = `https://imagedelivery.net/${accountHash}/${id}/public`;
      results.push(deliveryUrl);
      console.log(`✅ Staged image uploaded to Cloudflare: ${id}`);
    } catch (error) {
      console.error('Error uploading staged image:', error);
      throw error;
    }
  }

  return results;
}

/**
 * Validate that all images in a product have correct Cloudflare IDs
 *
 * Useful for auditing/debugging
 */
export async function validateProductImages(images: string[]): Promise<{
  valid: number;
  invalid: number;
  invalidUrls: string[];
}> {
  const invalidUrls: string[] = [];

  for (const imageUrl of images) {
    const imageId = extractCloudflareImageId(imageUrl);
    if (!imageId) {
      invalidUrls.push(imageUrl);
    }
  }

  return {
    valid: images.length - invalidUrls.length,
    invalid: invalidUrls.length,
    invalidUrls,
  };
}
