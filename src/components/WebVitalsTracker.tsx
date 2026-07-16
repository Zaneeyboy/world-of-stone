'use client';

import { useReportWebVitals } from 'next/web-vitals';
import { trackEvent } from '@/lib/firestore';

export default function WebVitalsTracker() {
  useReportWebVitals((metric) => {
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
