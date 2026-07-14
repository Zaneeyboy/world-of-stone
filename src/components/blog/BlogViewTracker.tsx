'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/firestore';

interface BlogViewTrackerProps {
  postId: string;
  slug: string;
}

export default function BlogViewTracker({ postId, slug }: BlogViewTrackerProps) {
  useEffect(() => {
    if (!postId) return;
    trackEvent('blog_view', postId, { slug });
  }, [postId, slug]);

  return null;
}
