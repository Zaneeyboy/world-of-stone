import type { Metadata } from 'next';
import { getPublicProducts } from '@/lib/publicData';
import { toShowroomStone } from '@/lib/showroom';
import ShowroomClient from './ShowroomClient';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Showroom',
  description: 'Browse World of Stone materials.',
  // A tool for showing customers in the workshop, not a page for search results.
  robots: { index: false, follow: false },
};

export default async function ShowroomPage() {
  let stones: ReturnType<typeof toShowroomStone>[] = [];
  try {
    stones = (await getPublicProducts()).map(toShowroomStone);
  } catch {
    // Database away during build: the page still renders, and fills in on the next visit.
  }
  return <ShowroomClient stones={stones} />;
}
