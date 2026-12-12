import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ProductHero } from '@/components/sections/ProductHero';
import { ProductDetails } from '@/components/sections/ProductDetails';
import { VesselStage } from '@/components/fluid/vessel-stage';
import { getProduct, products, slugs } from '@/lib/products';

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

// All three slugs are generated above, so this segment is really static.
// Opt out of the instant PPR shell: `params` decides between a product and a
// 404, and the pour overlay already covers the extra frames.
export const instant = false;

export async function generateMetadata(props: PageProps<'/collection/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params;
  const product = getProduct(slug);
  if (!product) return { title: 'Not found' };

  return {
    title: `${product.name} — Vessel`,
    description: `${product.tagline} ${product.concentration}, ${product.volume}. ${product.notes.top.join(', ')}, ${product.notes.heart.join(', ')} over ${product.notes.base.join(', ')}.`,
  };
}

export default async function ProductPage(props: PageProps<'/collection/[slug]'>) {
  const { slug } = await props.params;
  const product = getProduct(slug);
  if (!product) notFound();

  const others = slugs.filter((key) => key !== product.slug).map((key) => products[key]);

  return (
    <main>
      <VesselStage />
      <ProductHero product={product} />
      <ProductDetails product={product} others={others} />
    </main>
  );
}
