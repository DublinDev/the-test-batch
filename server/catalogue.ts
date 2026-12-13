/**
 * The catalogue is read-only seed data bundled with the code.
 * Everyone sees the same bakes, with the same ids, in the same order. It is never written to.
 */
import type { Allergen, Bake, BakeOption, CategoryId, DietaryTag, Review } from '../shared/types';

export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: 'pastries', name: 'Pastries' },
  { id: 'bread', name: 'Bread' },
  { id: 'cakes', name: 'Cakes' },
  { id: 'biscuits', name: 'Biscuits' },
];

export const DIETARY_TAGS: { id: DietaryTag; name: string }[] = [
  { id: 'vegan', name: 'Vegan' },
  { id: 'vegetarian', name: 'Vegetarian' },
  { id: 'gluten-free', name: 'Gluten free' },
  { id: 'nut-free', name: 'Nut free' },
];

const boxes = (single: number): BakeOption[] => [
  { id: 'single', label: 'Single', priceCents: single },
  { id: 'box-4', label: 'Box of 4', priceCents: Math.round((single * 4 * 0.95) / 5) * 5 },
  { id: 'box-6', label: 'Box of 6', priceCents: Math.round((single * 6 * 0.9) / 5) * 5 },
  { id: 'box-12', label: 'Box of 12', priceCents: Math.round((single * 12 * 0.85) / 5) * 5 },
];

const loaves = (whole: number): BakeOption[] => [
  { id: 'whole', label: 'Whole loaf', priceCents: whole },
  { id: 'half', label: 'Half loaf', priceCents: Math.round((whole * 0.55) / 5) * 5 },
];

const cakeSizes = (small: number): BakeOption[] => [
  { id: 'small', label: 'Small, serves 6', priceCents: small },
  { id: 'medium', label: 'Medium, serves 10', priceCents: Math.round((small * 1.5) / 50) * 50 },
  { id: 'large', label: 'Large, serves 16', priceCents: Math.round((small * 2.1) / 50) * 50 },
];

interface Seed {
  slug: string;
  name: string;
  category: CategoryId;
  summary: string;
  description: string;
  options: BakeOption[];
  dietary: DietaryTag[];
  allergens: Allergen[];
  rating: number;
  featured?: boolean;
  reviews: Review[];
}

const seeds: Seed[] = [
  {
    slug: 'butter-croissant',
    name: 'Butter Croissant',
    category: 'pastries',
    summary: 'Twenty-seven layers, three days in the making.',
    description:
      'Our classic croissant is laminated with cultured butter and proved overnight, so it shatters when you bite it and stays soft in the middle. Baked every morning from six.',
    options: boxes(290),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs'],
    rating: 4.8,
    featured: true,
    reviews: [
      { author: 'Aoife', rating: 5, text: 'Flaky, buttery, gone in a minute. The best croissant in town.' },
      { author: 'Marek', rating: 5, text: 'Still warm at half seven. I bought four and regret nothing.' },
      { author: 'Priya', rating: 4, text: 'Lovely, though they sell out early at the weekend.' },
    ],
  },
  {
    slug: 'pain-au-chocolat',
    name: 'Pain au Chocolat',
    category: 'pastries',
    summary: 'Two batons of dark chocolate in croissant dough.',
    description:
      'The same laminated dough as our croissant, wrapped around two batons of 64% dark chocolate. Best eaten slightly warm.',
    options: boxes(320),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs', 'soya'],
    rating: 4.7,
    reviews: [
      { author: 'Tomás', rating: 5, text: 'Proper chocolate, and plenty of it.' },
      { author: 'Hannah', rating: 4, text: 'Very good. I would like a third baton, but who would not.' },
    ],
  },
  {
    slug: 'almond-croissant',
    name: 'Almond Croissant',
    category: 'pastries',
    summary: 'Filled with frangipane and topped with flaked almonds.',
    description:
      'A day-old croissant given a second life: soaked in light syrup, filled with almond frangipane, covered in flaked almonds and baked again until crisp.',
    options: boxes(380),
    dietary: ['vegetarian'],
    allergens: ['gluten', 'milk', 'eggs', 'nuts'],
    rating: 4.9,
    featured: true,
    reviews: [
      { author: 'Niamh', rating: 5, text: 'Dangerously good. Sticky fingers guaranteed.' },
      { author: 'Luca', rating: 5, text: 'The frangipane is generous and not too sweet.' },
    ],
  },
  {
    slug: 'cinnamon-knot',
    name: 'Cinnamon Knot',
    category: 'pastries',
    summary: 'A soft cardamom dough twisted with cinnamon butter.',
    description:
      'A Swedish-style bun made from enriched dough with a little cardamom, knotted around cinnamon butter and finished with pearl sugar.',
    options: boxes(340),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs'],
    rating: 4.6,
    featured: true,
    reviews: [
      { author: 'Sofia', rating: 5, text: 'Tastes like a holiday in Stockholm.' },
      { author: 'Declan', rating: 4, text: 'Great with coffee. The pearl sugar gets everywhere.' },
    ],
  },
  {
    slug: 'raspberry-danish',
    name: 'Raspberry Danish',
    category: 'pastries',
    summary: 'Vanilla custard and fresh raspberries on crisp pastry.',
    description:
      'A square of laminated pastry holding vanilla custard and whole raspberries, glazed while warm.',
    options: boxes(360),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs'],
    rating: 4.5,
    reviews: [{ author: 'Emma', rating: 4, text: 'Sharp fruit, smooth custard. A good balance.' }],
  },
  {
    slug: 'country-sourdough',
    name: 'Country Sourdough',
    category: 'bread',
    summary: 'A 36-hour loaf with a dark, crackling crust.',
    description:
      'Made with our twelve-year-old starter, stoneground wheat and a little rye. Open crumb, chewy crust, and it keeps for four days.',
    options: loaves(650),
    dietary: ['vegan', 'vegetarian', 'nut-free'],
    allergens: ['gluten'],
    rating: 4.9,
    featured: true,
    reviews: [
      { author: 'Conor', rating: 5, text: 'The crust alone is worth the trip.' },
      { author: 'Yuki', rating: 5, text: 'Makes the best toast I have ever had.' },
      { author: 'Beth', rating: 4, text: 'Excellent bread. Hard to slice thinly when fresh.' },
    ],
  },
  {
    slug: 'seeded-rye',
    name: 'Seeded Rye',
    category: 'bread',
    summary: 'Dense, dark and packed with five kinds of seed.',
    description:
      'A tin loaf of wholegrain rye with sunflower, pumpkin, linseed, poppy and sesame seeds. Slices thinly and suits smoked fish or strong cheese.',
    options: loaves(700),
    dietary: ['vegan', 'vegetarian', 'nut-free'],
    allergens: ['gluten', 'sesame'],
    rating: 4.4,
    reviews: [{ author: 'Ingrid', rating: 5, text: 'Finally a proper rye bread. Reminds me of home.' }],
  },
  {
    slug: 'olive-focaccia',
    name: 'Olive Focaccia',
    category: 'bread',
    summary: 'Olive oil, rosemary, sea salt and green olives.',
    description:
      'A tall, airy focaccia dimpled by hand, soaked in extra virgin olive oil and topped with rosemary, flaky salt and Nocellara olives.',
    options: loaves(550),
    dietary: ['vegan', 'vegetarian', 'nut-free'],
    allergens: ['gluten'],
    rating: 4.7,
    reviews: [{ author: 'Giulia', rating: 5, text: 'As good as my nonna made, and I do not say that lightly.' }],
  },
  {
    slug: 'brioche-loaf',
    name: 'Brioche Loaf',
    category: 'bread',
    summary: 'Rich, golden and soft enough to tear.',
    description:
      'An enriched loaf made with free-range eggs and plenty of butter. Makes outstanding French toast.',
    options: loaves(600),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs'],
    rating: 4.6,
    reviews: [{ author: 'Rachel', rating: 5, text: 'Sunday French toast has never been better.' }],
  },
  {
    slug: 'gluten-free-oat-loaf',
    name: 'Gluten Free Oat Loaf',
    category: 'bread',
    summary: 'A soft oat and buckwheat loaf with no wheat at all.',
    description:
      'Baked in a separate kitchen from certified gluten-free oats and buckwheat. Soft, slightly sweet and good for sandwiches.',
    options: loaves(720),
    dietary: ['vegan', 'vegetarian', 'gluten-free', 'nut-free'],
    allergens: [],
    rating: 4.3,
    reviews: [{ author: 'Ciara', rating: 4, text: 'The best gluten-free loaf I have found. It does not crumble.' }],
  },
  {
    slug: 'lemon-drizzle-cake',
    name: 'Lemon Drizzle Cake',
    category: 'cakes',
    summary: 'Sharp, sticky and soaked right through.',
    description:
      'A buttery sponge made with the zest of four lemons and drenched in lemon syrup while hot, then finished with a crackly sugar crust.',
    options: cakeSizes(1800),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs'],
    rating: 4.8,
    featured: true,
    reviews: [
      { author: 'Margaret', rating: 5, text: 'Properly lemony. My book club demolished it.' },
      { author: 'Sam', rating: 5, text: 'Moist all the way through, even on day three.' },
    ],
  },
  {
    slug: 'chocolate-celebration-cake',
    name: 'Chocolate Celebration Cake',
    category: 'cakes',
    summary: 'Three layers of chocolate sponge with ganache.',
    description:
      'Three layers of dark chocolate sponge filled and covered with whipped ganache. Add a message on top at checkout and we will pipe it by hand.',
    options: cakeSizes(3200),
    dietary: ['vegetarian'],
    allergens: ['gluten', 'milk', 'eggs', 'soya', 'nuts'],
    rating: 4.9,
    featured: true,
    reviews: [
      { author: 'Fiona', rating: 5, text: 'Ordered for a 40th. Looked beautiful and tasted even better.' },
      { author: 'Raj', rating: 5, text: 'Rich without being heavy. The piping was perfect.' },
    ],
  },
  {
    slug: 'carrot-walnut-cake',
    name: 'Carrot and Walnut Cake',
    category: 'cakes',
    summary: 'Spiced carrot sponge with cream cheese icing.',
    description:
      'Grated carrot, toasted walnuts, cinnamon and nutmeg under a thick layer of cream cheese icing.',
    options: cakeSizes(2400),
    dietary: ['vegetarian'],
    allergens: ['gluten', 'milk', 'eggs', 'nuts'],
    rating: 4.5,
    reviews: [{ author: 'Joan', rating: 4, text: 'Lovely spice. I would take even more icing.' }],
  },
  {
    slug: 'vegan-chocolate-brownie',
    name: 'Vegan Chocolate Brownie',
    category: 'cakes',
    summary: 'Fudgy in the middle, crackly on top, no dairy.',
    description:
      'Made with dark chocolate, olive oil and aquafaba. Nobody guesses it is vegan until they are told.',
    options: boxes(330),
    dietary: ['vegan', 'vegetarian', 'nut-free'],
    allergens: ['gluten', 'soya'],
    rating: 4.6,
    reviews: [{ author: 'Zoe', rating: 5, text: 'I served these to my dad and he asked for the recipe.' }],
  },
  {
    slug: 'oat-raisin-cookie',
    name: 'Oat and Raisin Cookie',
    category: 'biscuits',
    summary: 'Chewy, the size of your palm, with a hint of cinnamon.',
    description:
      'Jumbo oats, plump raisins and brown sugar, baked so the edges are crisp and the middle stays chewy.',
    options: boxes(240),
    dietary: ['vegetarian', 'nut-free'],
    allergens: ['gluten', 'milk', 'eggs'],
    rating: 4.2,
    reviews: [{ author: 'Pat', rating: 4, text: 'A proper cookie. Raisin sceptics should try it anyway.' }],
  },
  {
    slug: 'almond-shortbread',
    name: 'Almond Shortbread',
    category: 'biscuits',
    summary: 'Crumbly, buttery fingers made with ground almonds.',
    description:
      'A gluten-free shortbread made with ground almonds and rice flour, cut into fingers and dusted with caster sugar.',
    options: boxes(190),
    dietary: ['vegetarian', 'gluten-free'],
    allergens: ['milk', 'nuts'],
    rating: 4.4,
    reviews: [{ author: 'Eileen', rating: 5, text: 'Melts in the mouth. You would never know it is gluten free.' }],
  },
];

export const BAKES: Bake[] = seeds.map((seed, index) => ({
  id: index + 1,
  slug: seed.slug,
  name: seed.name,
  category: seed.category,
  summary: seed.summary,
  description: seed.description,
  priceCents: seed.options[0].priceCents,
  options: seed.options,
  dietary: seed.dietary,
  allergens: seed.allergens,
  rating: seed.rating,
  featured: seed.featured ?? false,
  image: `/images/${seed.slug}.svg`,
  reviews: seed.reviews,
}));

export const ALLERGENS: { id: Allergen; name: string }[] = [
  { id: 'gluten', name: 'Gluten' },
  { id: 'milk', name: 'Milk' },
  { id: 'eggs', name: 'Eggs' },
  { id: 'nuts', name: 'Nuts' },
  { id: 'soya', name: 'Soya' },
  { id: 'sesame', name: 'Sesame' },
];
