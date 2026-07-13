/**
 * Product-related constants
 *
 * Used throughout admin forms, filters, and queries
 */

export const PRODUCT_CATEGORIES = ['kitchen-tops', 'backsplash', 'walls', 'flooring', 'bathrooms', 'outdoor', 'stairs', 'fireplaces', 'decorative', 'other'] as const;

export const PRODUCT_FINISHES = ['polished', 'honed', 'brushed', 'flamed', 'riven', 'other'] as const;

export const PRODUCT_VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public (Live)', description: 'Visible on catalog' },
  { value: 'draft', label: 'Draft', description: 'Work in progress; not visible' },
  { value: 'hidden', label: 'Hidden', description: 'Out of stock; may be restocked' },
  { value: 'coming-soon', label: 'Coming Soon', description: 'Teaser; limited visibility' },
  { value: 'out-of-stock', label: 'Out of Stock', description: 'Discontinued; not available' },
] as const;

/**
 * Helper: Get label for visibility status
 */
export function getVisibilityLabel(status: string): string {
  const option = PRODUCT_VISIBILITY_OPTIONS.find((opt) => opt.value === status);
  return option?.label ?? status;
}

/**
 * Helper: Get description for visibility status
 */
export function getVisibilityDescription(status: string): string {
  const option = PRODUCT_VISIBILITY_OPTIONS.find((opt) => opt.value === status);
  return option?.description ?? '';
}

/**
 * Helper: Get label for finish
 */
export function getFinishLabel(finish: string): string {
  const labels: Record<string, string> = {
    polished: 'Polished',
    honed: 'Honed',
    brushed: 'Brushed',
    flamed: 'Flamed',
    riven: 'Riven',
    other: 'Other',
  };
  return labels[finish] ?? finish;
}

/**
 * Helper: Get label for category
 */
export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    'kitchen-tops': 'Kitchen Tops',
    walls: 'Walls',
    flooring: 'Flooring',
    bathrooms: 'Bathrooms',
    outdoor: 'Outdoor',
    stairs: 'Stairs',
    fireplaces: 'Fireplaces',
    decorative: 'Decorative',
    other: 'Other',
  };
  return labels[category] ?? category;
}
