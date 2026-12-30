import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductAdvancedSearch } from '@/components/ProductAdvancedSearch';
import type { Product } from '@/types';

vi.mock('@/lib/track', () => ({
  trackEvent: vi.fn(),
}));

const products: Product[] = [
  {
    id: 'p1',
    slug: 'granite-black',
    name: 'Black Granite',
    description: 'desc',
    materialType: 'granite',
    color: 'Black',
    colorTags: ['black', 'dark'],
    finish: 'polished',
    characteristics: { veining: true, metallic: true },
    images: ['https://example.com/a.jpg'],
    pricePerSqFt: 180,
    featured: false,
    hidden: false,
    visibility: 'public',
    categories: [],
    tags: [],
    availability: 'in_stock',
    useCases: [],
    viewCount: 0,
    inquiryCount: 0,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'p2',
    slug: 'marble-white',
    name: 'White Marble',
    description: 'desc',
    materialType: 'marble',
    color: 'White',
    colorTags: ['white'],
    finish: 'honed',
    characteristics: { veining: true },
    images: ['https://example.com/b.jpg'],
    pricePerSqFt: 320,
    featured: false,
    hidden: false,
    visibility: 'public',
    categories: [],
    tags: [],
    availability: 'in_stock',
    useCases: [],
    viewCount: 0,
    inquiryCount: 0,
    createdAt: 1,
    updatedAt: 1,
  },
];

describe('ProductAdvancedSearch', () => {
  it('filters results by material type', async () => {
    const user = userEvent.setup();
    render(<ProductAdvancedSearch products={products} displayResults={true} />);

    expect(screen.getByText(/Results/)).toHaveTextContent('(2)');

    await user.click(screen.getByLabelText('Granite'));

    expect(screen.getByText(/Results/)).toHaveTextContent('(1)');
    expect(screen.getByText('Black Granite')).toBeInTheDocument();
    expect(screen.queryByText('White Marble')).not.toBeInTheDocument();
  });

  it('supports color keyword filtering', async () => {
    const user = userEvent.setup();
    render(<ProductAdvancedSearch products={products} displayResults={true} />);

    await user.click(screen.getByRole('button', { name: /Color Keyword/i }));
    await user.type(screen.getByPlaceholderText(/e.g., black/i), 'white');

    expect(screen.getByText(/Results/)).toHaveTextContent('(1)');
    expect(screen.getByText('White Marble')).toBeInTheDocument();
  });
});
