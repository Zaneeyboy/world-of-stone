import 'server-only';
import { revalidateTag } from 'next/cache';
import type { SiteContent } from '../refreshSite';

/** Server version of refreshSite: expires one kind of public content after an admin save. */
export async function refreshSite(content: SiteContent): Promise<void> {
  try {
    revalidateTag(content, { expire: 0 });
  } catch {
    // The save itself worked. The site catches up within a day at worst.
  }
}
