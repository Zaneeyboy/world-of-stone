import 'server-only';
/**
 * Server half of the image cleanup: deletes Cloudflare images that a product or
 * blog post no longer uses, and records failures for admin review. Runs only on
 * the server, so the Cloudflare token and Firestore writes never touch the browser.
 */
import { adminDb } from '@/lib/firebaseAdmin';
import { extractCloudflareImageId, getOrphanedImageUrls } from '../imageCleanup';

type Failure = { imageUrl: string; imageId: string; error: string };

async function deleteCloudflareImage(imageId: string): Promise<void> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    throw new Error('Missing Cloudflare credentials: CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
  }
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/${encodeURIComponent(imageId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Cloudflare delete failed (${response.status}): ${await response.text()}`);
  }
}

async function logImageCleanupFailures(ownerId: string, failures: Failure[]): Promise<void> {
  try {
    await adminDb.collection('imagecleanupfailures').add({ productId: ownerId, failures, failedAt: new Date(), resolved: false });
  } catch (err) {
    console.error('Could not log cleanup failures:', err);
  }
}

async function deleteImages(ownerId: string, imageUrls: string[]): Promise<void> {
  const failures: Failure[] = [];
  for (const imageUrl of Array.from(new Set(imageUrls.filter(Boolean)))) {
    // External images (for example Unsplash) are not ours to delete.
    if (!imageUrl.includes('imagedelivery.net')) continue;
    const imageId = extractCloudflareImageId(imageUrl);
    if (!imageId) {
      failures.push({ imageUrl, imageId: 'unknown', error: 'Could not parse image URL' });
      continue;
    }
    try {
      await deleteCloudflareImage(imageId);
    } catch (err) {
      failures.push({ imageUrl, imageId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  if (failures.length > 0) await logImageCleanupFailures(ownerId, failures);
}

/** Deletes images that were removed from a product. Failures are logged, never thrown. */
export async function cleanupOrphanedImages(productId: string, oldImages: string[], newImages: string[]): Promise<void> {
  const orphaned = getOrphanedImageUrls(oldImages, newImages);
  if (orphaned.length > 0) await deleteImages(productId, orphaned);
}

/** Deletes every image of a deleted product. */
export async function cleanupProductImages(productId: string, images: string[]): Promise<void> {
  if (images.length > 0) await deleteImages(productId, images);
}

/** Deletes every Cloudflare image a deleted blog post used. */
export async function cleanupBlogPostImages(blogPostId: string, images: string[]): Promise<void> {
  if (images.length > 0) await deleteImages(`blog:${blogPostId}`, images);
}
