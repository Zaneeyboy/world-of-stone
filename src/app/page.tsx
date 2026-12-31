import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HeroSection from '@/components/HeroSection';
import StatsBanner from '@/components/StatsBanner';
import FeaturedMaterials from '@/components/FeaturedMaterials';
import MaterialCategories from '@/components/MaterialCategories';
import AboutSection from '@/components/AboutSection';
import RecentProjects from '@/components/RecentProjects';
import ProcessSection from '@/components/ProcessSection';
import TestimonialSection from '@/components/TestimonialSection';
import ContactBanner from '@/components/ContactBanner';
import WhatsAppButton from '@/components/WhatsAppButton';
import FeaturedBlogPost from '@/components/FeaturedBlogPost';
import QuickQuote from '@/components/QuickQuote';
import KitchenGallery from '@/components/KitchenGallery';
import VisitShowroom from '@/components/VisitShowroom';
import CraftsmanshipSection from '@/components/CraftsmanshipSection';
import { MATERIAL_LABELS } from '@/lib/materials';
import type { QuoteStone } from '@/lib/quickQuote';
import { getFeaturedPosts, getPublicProducts, getPublicProjects } from '@/lib/publicData';
import type { MaterialType, Product } from '@/types';

export const revalidate = 86400;

const PRIMARY_CATEGORY_TYPES: MaterialType[] = ['granite', 'marble', 'quartz', 'onyx'];

const LABELS: Record<string, string> = { granite: 'Granite', marble: 'Marble', quartz: 'Quartz', onyx: 'Onyx' };

/** Three featured stones, a different set each day, the same for everyone. */
function pickForToday(items: Product[]): Product[] {
  let seed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
  const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export default async function HomePage() {
  const [products, projects, featuredBlogPosts] = await Promise.all([getPublicProducts(), getPublicProjects(), getFeaturedPosts(3)]);
  const featuredProducts = pickForToday(products.filter((p) => p.featured));
  const recentProjects = projects.filter((p) => p.featured).slice(0, 3);
  const primaryCategories = PRIMARY_CATEGORY_TYPES.map((slug) => {
    const matches = products.filter((p) => p.materialType === slug);
    return { slug, name: LABELS[slug], count: matches.length, image: matches.find((p) => p.images.length)?.images[0] };
  });

  const quoteStones: QuoteStone[] = products
    .map((p) => ({ slug: p.slug || p.id, name: p.name, materialLabel: MATERIAL_LABELS[p.materialType] ?? 'Stone', pricePerSqFt: p.pricePerSqFt && p.pricePerSqFt > 0 ? p.pricePerSqFt : null }))
    .sort((a, b) => a.materialLabel.localeCompare(b.materialLabel) || a.name.localeCompare(b.name));

  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='focus:outline-none'>
        <HeroSection />
        <StatsBanner />
        <FeaturedMaterials products={featuredProducts} />
        <MaterialCategories categories={primaryCategories} />
        <KitchenGallery projects={projects} />
        <VisitShowroom />
        <CraftsmanshipSection projects={projects.filter((p) => p.featured).concat(projects.filter((p) => !p.featured))} />
        <TestimonialSection />
        <QuickQuote stones={quoteStones} />
        <AboutSection />
        <RecentProjects projects={recentProjects} />
        <ProcessSection />
        <FeaturedBlogPost posts={featuredBlogPosts} />
        <ContactBanner />
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
