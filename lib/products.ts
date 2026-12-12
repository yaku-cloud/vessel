import type { ScentKey } from '@/components/fluid/fluid-presets';

export type Product = {
  slug: ScentKey;
  name: string;
  tagline: string;
  family: string;
  /** How the sim is tuned for this scent, in the buyer's terms. */
  behaviour: string;
  concentration: string;
  volume: string;
  price: number;
  /** Solid accent — the colour the screen fills with on the pour. */
  accent: string;
  /** Accent at low alpha, for hover washes and rules. */
  wash: string;
  notes: { top: string[]; heart: string[]; base: string[] };
  description: string;
  /** Approved atelier line (copy pass — was stage/time data). */
  atelier: string;
  /** Buy-block options. First entry is the house format (real data above). */
  sizes: { volume: string; price: number }[];
  /** Editorial pull line on the product page. */
  editorial: string;
};

export const products = {
  still: {
    slug: 'still',
    name: 'Still',
    tagline: 'Cool water at rest.',
    family: 'White floral · musk',
    behaviour: 'Thin · settles the moment you stop',
    concentration: 'Eau de parfum',
    volume: '50 ml',
    price: 185,
    accent: '#B8CCDB',
    wash: 'rgba(184, 204, 219, 0.14)',
    notes: {
      top: ['Bergamot water', 'Neroli', 'Wet stone'],
      heart: ['Orris butter', 'Rice steam', 'Freesia'],
      base: ['White musk', 'Vetiver', 'Sea salt'],
    },
    description:
      'Distilled from a single question: what does a room smell like ten minutes after the window is closed and the glass is empty? Orris carries the cold, musk keeps it from turning sharp, and the whole thing sits close to skin rather than in the air around it.',
    // Approved draft (locked string, copy pass).
    atelier:
      'We macerate the orris cold for six weeks; warm, it turns to powder and loses the rice steam.',
    sizes: [
      { volume: '50 ml', price: 185 },
    ],
    // Approved draft (locked string, copy pass).
    editorial: 'The orris sinks; the musk stays on the surface.',
  },
  amber: {
    slug: 'amber',
    name: 'Amber',
    tagline: 'Slow resin, held heat.',
    family: 'Resin · tobacco',
    behaviour: 'Viscous · moves late, leaves a trail',
    concentration: 'Extrait de parfum',
    volume: '30 ml',
    price: 240,
    accent: '#DB9E47',
    wash: 'rgba(219, 158, 71, 0.16)',
    notes: {
      top: ['Saffron thread', 'Mandarin peel'],
      heart: ['Labdanum', 'Tobacco flower', 'Beeswax'],
      base: ['Benzoin', 'Tonka', 'Oud dust'],
    },
    description:
      'The resin is aged two years before it goes near a bottle, which is why the opening arrives already warm instead of lighting off the alcohol. Heavy in the way that only a good amber can be: it does not evaporate so much as stay, and move with you.',
    // Approved draft (locked string, copy pass).
    atelier:
      'The labdanum goes in whole, because ground it releases its resin too fast and the tobacco flower never opens.',
    sizes: [
      { volume: '30 ml', price: 240 },
    ],
    // Approved draft (locked string, copy pass).
    editorial: 'Labdanum holds its heat after the smoke has gone.',
  },
  undertow: {
    slug: 'undertow',
    name: 'Undertow',
    tagline: 'Cold current, pulling.',
    family: 'Marine · green',
    behaviour: 'Turbulent · never quite settles',
    concentration: 'Eau de parfum',
    volume: '50 ml',
    price: 195,
    accent: '#1A6B75',
    wash: 'rgba(26, 107, 117, 0.18)',
    notes: {
      top: ['Sea salt', 'Green fig', 'Watercress'],
      heart: ['Black tea', 'Cypress', 'Kelp absolute'],
      base: ['Oakmoss', 'Ambergris', 'Cedar ash'],
    },
    description:
      'Not a beach scent. This is the waterline in November: salt pulled from cold rock, tea steeped too long, moss scraped off the north side of a tree. Ambergris keeps the salt from going flat, and it is the reason the base still moves after four hours.',
    // Approved draft (locked string, copy pass).
    atelier:
      'Kelp absolute goes in last, off the heat, or the salt clouds the batch before the oakmoss can settle.',
    sizes: [
      { volume: '50 ml', price: 195 },
    ],
    // Approved draft (locked string, copy pass).
    editorial: 'Salt pulls the green under and holds it there.',
  },
} satisfies Record<ScentKey, Product>;

export type Slug = keyof typeof products;

export const slugs = Object.keys(products) as Slug[];

export function getProduct(slug: string): Product | undefined {
  return (products as Record<string, Product | undefined>)[slug];
}
