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
import { getProducts, getProjects, getFeaturedBlogPosts } from '@/lib/firestore';
import { unstable_cache } from 'next/cache';
import type { MaterialType, Product, BlogPost } from '@/types';

export const revalidate = 86400;

const PRIMARY_CATEGORY_TYPES: MaterialType[] = ['granite', 'marble', 'quartz', 'onyx'];

const getDailyFeaturedMaterials = unstable_cache(
  async (): Promise<Product[]> => {
    const featured = await getProducts(undefined, 'featured', 200)
      .then((items) => items.filter((item) => item.featured))
      .catch(() => []);

    if (featured.length <= 3) return featured;

    // Deterministic day-based shuffle so one set is chosen and cached per day.
    const daySeed = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let seed = Number(daySeed) || 1;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const shuffled = [...featured];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, 3);
  },
  ['home-featured-materials-daily'],
  { revalidate: 86400 },
);

const getDailyPrimaryCategories = unstable_cache(
  async (): Promise<Array<{ slug: MaterialType; name: string; count: number; image?: string }>> => {
    const products = await getProducts(undefined, 'newest', 300).catch(() => []);

    const labels: Record<MaterialType, string> = {
      granite: 'Granite',
      marble: 'Marble',
      quartz: 'Quartz',
      quartzite: 'Quartzite',
      limestone: 'Limestone',
      travertine: 'Travertine',
      sandstone: 'Sandstone',
      slate: 'Slate',
      onyx: 'Onyx',
      coral_stone: 'Coral Stone',
      flagstone: 'Flagstone',
      other: 'Other',
    };

    return PRIMARY_CATEGORY_TYPES.map((materialType) => {
      const matches = products.filter((product) => product.materialType === materialType);
      return {
        slug: materialType,
        name: labels[materialType],
        count: matches.length,
        image: matches.find((item) => item.images?.length)?.images?.[0],
      };
    });
  },
  ['home-primary-categories-daily'],
  { revalidate: 86400 },
);

const getDailyFeaturedBlogPosts = unstable_cache(
  async (): Promise<BlogPost[]> => {
    return getFeaturedBlogPosts(3).catch(() => []);
  },
  ['home-featured-blog-posts-daily'],
  { revalidate: 86400 },
);

export default async function HomePage() {
  const [featuredProducts, primaryCategories, recentProjects, featuredBlogPosts] = await Promise.all([
    getDailyFeaturedMaterials(),
    getDailyPrimaryCategories(),
    getProjects(true)
      .then((p) => p.slice(0, 3))
      .catch(() => []),
    getDailyFeaturedBlogPosts(),
  ]);

  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <StatsBanner />
        <FeaturedMaterials products={featuredProducts} />
        <MaterialCategories categories={primaryCategories} />
        <AboutSection />
        <RecentProjects projects={recentProjects} />
        <ProcessSection />
        <FeaturedBlogPost posts={featuredBlogPosts} />
        <TestimonialSection />
        <ContactBanner />
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
