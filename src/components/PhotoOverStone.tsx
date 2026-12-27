'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import cfImageLoader from '@/lib/cfImageLoader';

/**
 * A photo that quietly removes itself if it fails to load, so the drawn stone
 * underneath shows instead of a broken image. Uses the Cloudflare loader, set here
 * because a server component can't pass a function to the client.
 */
export default function PhotoOverStone({ src, alt, className = '', ...rest }: Omit<ImageProps, 'onError' | 'loader'>) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return <Image src={src} alt={alt} loader={cfImageLoader} className={className} onError={() => setFailed(true)} {...rest} />;
}
