import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { ProductDetailSkeleton } from '@/components/Skeleton';

export default function ProductLoading() {
  return (
    <>
      <Navbar />
      <main id='main-content' className='min-h-screen pt-24 pb-16 lg:pb-20'>
        <ProductDetailSkeleton />
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
