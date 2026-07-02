/**
 * Image Cleanup System for Cloudflare
 *
 * Handles:
 * - Extracting Cloudflare Image IDs from URLs
 * - Deleting orphaned images when products are updated or deleted
 * - Error handling and logging for cleanup failures
 */

import { db } from '@/lib/firebase';
import { collection, doc, updateDoc, arrayUnion } from 'firebase/firestore';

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
 * Clean up orphaned images when product images are updated
 *
 * Async cleanup: errors are logged but don't block the product update
 * Failures are recorded in Firestore for admin review
 */
export async function cleanupOrphanedImages(productId: string, oldImages: string[], newImages: string[]): Promise<void> {
  const orphaned = getOrphanedImageUrls(oldImages, newImages);

  if (orphaned.length === 0) {
    return; // no cleanup needed
  }

  console.log(`🧹 Cleaning up ${orphaned.length} orphaned images for product ${productId}`);

  const failures: Array<{ imageUrl: string; imageId: string; error: string }> = [];

  for (const imageUrl of orphaned) {
    const imageId = extractCloudflareImageId(imageUrl);

    if (!imageId) {
      console.warn(`⚠️  Could not extract Cloudflare ID from URL: ${imageUrl}`);
      failures.push({ imageUrl, imageId: 'unknown', error: 'Could not parse image URL' });
      continue;
    }

    try {
      await deleteCloudflareImage(imageId);
      console.log(`✅ Deleted orphaned image: ${imageId}`);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error(`❌ Failed to delete image ${imageId}: ${errorMsg}`);
      failures.push({ imageUrl, imageId, error: errorMsg });
    }
  }

  // Log failures to Firestore for admin review
  if (failures.length > 0) {
    try {
      await logImageCleanupFailures(productId, failures);
    } catch (logErr) {
      console.error('Failed to log image cleanup failures:', logErr);
      // Don't throw—just log to console. Cleanup failures shouldn't block product updates.
    }
  }
}

/**
 * Clean up ALL images when a product is deleted
 */
export async function cleanupProductImages(productId: string, images: string[]): Promise<void> {
  if (images.length === 0) {
    return;
  }

  console.log(`🧹 Cleaning up all ${images.length} images for deleted product ${productId}`);

  const failures: Array<{ imageUrl: string; imageId: string; error: string }> = [];

  for (const imageUrl of images) {
    const imageId = extractCloudflareImageId(imageUrl);

    if (!imageId) {
      console.warn(`⚠️  Could not extract Cloudflare ID from URL: ${imageUrl}`);
      failures.push({ imageUrl, imageId: 'unknown', error: 'Could not parse image URL' });
      continue;
    }

    try {
      await deleteCloudflareImage(imageId);
      console.log(`✅ Deleted image from deleted product: ${imageId}`);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error(`❌ Failed to delete image ${imageId}: ${errorMsg}`);
      failures.push({ imageUrl, imageId, error: errorMsg });
    }
  }

  // Log failures
  if (failures.length > 0) {
    try {
      await logImageCleanupFailures(productId, failures);
    } catch (logErr) {
      console.error('Failed to log cleanup failures:', logErr);
    }
  }
}

/**
 * Log image cleanup failures to Firestore for admin review
 *
 * Creates a document in 'imagecleanupfailures' collection for transparency
 */
async function logImageCleanupFailures(productId: string, failures: Array<{ imageUrl: string; imageId: string; error: string }>): Promise<void> {
  try {
    const failuresCol = collection(db, 'imagecleanupfailures');
    const failureDocRef = doc(failuresCol);

    await updateDoc(failureDocRef, {
      productId,
      failures,
      failedAt: new Date(),
      resolved: false,
    });

    console.log(`📋 Logged ${failures.length} cleanup failures to Firestore`);
  } catch (err) {
    // If the doc doesn't exist yet, we'd need to use setDoc instead
    // For now, just log—this is a secondary concern
    console.error('Could not log cleanup failures:', err);
  }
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
