'use client';

import { useReportWebVitals } from 'next/web-vitals';
import { trackEvent } from '@/lib/track';

/** One visit in five is plenty for the averages, and saves writing to the database. */
const sampled = Math.random() < 0.2;

export default function WebVitalsTracker() {
  useReportWebVitals((metric) => {
    if (!sampled || !['LCP', 'INP', 'CLS'].includes(metric.name)) return;
    // Keep payload compact and consistent for dashboard aggregation.
    trackEvent('web_vital', metric.name, {
      value: Number(metric.value.toFixed(2)),
      rating: metric.rating,
      navigationType: metric.navigationType,
      page: typeof window !== 'undefined' ? window.location.pathname : '',
      id: metric.id,
    });
  });

  return null;
}
