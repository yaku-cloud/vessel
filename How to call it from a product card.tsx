'use client';
import { useRouter } from 'next/navigation';
import { pourTransition } from '@/components/transitions/PourTransition';
import { presets } from '@/components/fluid/fluid-presets';

export function ProductCard({ slug, accent }: { slug: 'still'|'amber'|'undertow'; accent: string }) {
  const router = useRouter();

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    pourTransition({
      origin: e.currentTarget,
      color: accent,
      navigate: () => router.push(`/collection/${slug}`),
    });
  };

  return (
    <a href={`/collection/${slug}`} onClick={onClick} className="block">
      {/* card content */}
    </a>
  );
}