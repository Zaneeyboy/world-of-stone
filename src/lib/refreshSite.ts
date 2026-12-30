import { auth } from './firebase';

export type SiteContent = 'products' | 'projects' | 'promotions' | 'blog' | 'testimonials' | 'settings';

/** Tells the public site to reload one kind of content after an admin saves it. */
export async function refreshSite(content: SiteContent): Promise<void> {
  try {
    const token = await auth?.currentUser?.getIdToken();
    if (!token) return;
    await fetch('/api/admin/revalidate-content', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
  } catch {
    // The save itself worked. The site catches up within a day at worst.
  }
}
