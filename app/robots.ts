import type { MetadataRoute } from 'next';

// /test is the RippleLink + CustomCursor smoke test: it stays deployed but is kept out of search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/test' } };
}
