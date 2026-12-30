import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { ProductDetailSkeleton } from '@/components/Skeleton';

export default function ProductLoading() {
  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='min-h-screen pt-24 pb-16 lg:pb-20 focus:outline-none'>
        <ProductDetailSkeleton />
      </main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
