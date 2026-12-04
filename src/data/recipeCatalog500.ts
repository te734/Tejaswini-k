import { CURATED_RECIPES, GENERATED_IMAGES } from './nutritionData';
import { INTERNATIONAL_RECIPES, type RichRecipe } from './internationalLibrary';
import { WORLD_COUNTRY_RECIPES_250 } from './worldCountries85';

type RecipeCategory = RichRecipe['category'];
type CuisineType = RichRecipe['cuisine'];
type DietType = RichRecipe['dietType'];

interface ProteinOption {
  name: string;
  grams: string;
  dietType: DietType;
  allergens: string[];
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
  micros: string;
}

interface BaseOption {
  name: string;
  grams: string;
  allergens: string[];
  kcal: number;
  c: number;
  p: number;
  f: number;
  fib: number;
  gi: RichRecipe['giLevel'];
}

interface FlavorTemplate {
  cuisine: CuisineType;
  style: string;
  veggie: string;
  finisher: string;
  prepMethod: string;
  extraSodium: number;
  extraSugar: number;
}

const PROTEINS: ProteinOption[] = [
  {
    name: 'Grilled Paneer',
    grams: '120g low-fat paneer cubes',
    dietType: 'vegetarian',
    allergens: ['dairy'],
    kcal: 225,
    p: 20,
    c: 4,
    f: 14,
    fib: 0,
    micros: 'Calcium, Phosphorus, Casein Protein',
  },
  {
    name: 'Spiced Tofu',
    grams: '140g extra-firm organic tofu',
    dietType: 'vegan',
    allergens: ['soy'],
    kcal: 155,
    p: 17,
    c: 3,
    f: 8,
    fib: 2,
    micros: 'Isoflavones, Plant Iron, Calcium',
  },
  {
    name: 'Roasted Chickpeas',
    grams: '130g cooked chickpeas',
    dietType: 'vegan',
    allergens: [],
    kcal: 185,
    p: 10,
    c: 30,
    f: 3,
    fib: 8,
    micros: 'Folate, Manganese, Prebiotic Fiber',
  },
  {
    name: 'Moong Sprouts & Dal',
    grams: '140g steamed green moong sprouts',
    dietType: 'vegan',
    allergens: [],
    kcal: 145,
    p: 11,
    c: 23,
    f: 1,
    fib: 7,
    micros: 'Folate, Plant Iron, Vitamin K',
  },
  {
    name: 'Black Lentils & Edamame',
    grams: '120g cooked lentils + shelled edamame',
    dietType: 'vegan',
    allergens: ['soy'],
    kcal: 175,
    p: 15,
    c: 21,
    f: 3,
    fib: 8,
    micros: 'Folate, Magnesium, Potassium',
  },
  {
    name: 'Pasture-Raised Eggs',
    grams: '3 boiled or poached whole eggs',
    dietType: 'eggetarian',
    allergens: ['eggs'],
    kcal: 210,
    p: 19,
    c: 1,
    f: 14,
    fib: 0,
    micros: 'Choline, Vitamin D, B12, Lutein',
  },
  {
    name: 'Strained Greek Yogurt',
    grams: '180g unsweetened strained Greek yogurt',
    dietType: 'vegetarian',
    allergens: ['dairy'],
    kcal: 115,
    p: 18,
    c: 7,
    f: 1,
    fib: 0,
    micros: 'Probiotics, Calcium, Riboflavin',
  },
  {
    name: 'Herb-Grilled Chicken',
    grams: '140g skinless chicken breast',
    dietType: 'non_vegetarian',
    allergens: [],
    kcal: 220,
    p: 39,
    c: 0,
    f: 5,
    fib: 0,
    micros: 'Niacin B3, Vitamin B6, Selenium',
  },
  {
    name: 'Wild Atlantic Salmon',
    grams: '135g wild salmon fillet',
    dietType: 'non_vegetarian',
    allergens: ['fish'],
    kcal: 260,
    p: 30,
    c: 0,
    f: 15,
    fib: 0,
    micros: 'Omega-3 EPA/DHA, Astaxanthin, Vitamin D',
  },
  {
    name: 'Seared Tempeh',
    grams: '125g fermented soy tempeh strips',
    dietType: 'vegan',
    allergens: ['soy'],
    kcal: 235,
    p: 24,
    c: 9,
    f: 12,
    fib: 6,
    micros: 'Probiotics, Copper, Manganese, Iron',
  },
];

const BASES_BY_GOAL: Record<RecipeCategory, BaseOption[]> = {
  weight_loss: [
    { name: 'Tri-Color Quinoa', grams: '100g cooked quinoa', allergens: [], kcal: 120, c: 21, p: 4, f: 2, fib: 3, gi: 'Low GI' },
    { name: 'Cauliflower & Broccoli Rice', grams: '180g riced cauliflower & florets', allergens: [], kcal: 48, c: 9, p: 4, f: 0, fib: 4, gi: 'Low GI' },
    { name: 'Millet Jowar Phulka', grams: '2 thin jowar/millet rotis (75g)', allergens: [], kcal: 175, c: 34, p: 5, f: 2, fib: 5, gi: 'Low GI' },
    { name: 'Spiralized Zucchini', grams: '220g fresh zucchini ribbons', allergens: [], kcal: 40, c: 7, p: 3, f: 1, fib: 3, gi: 'Low GI' },
    { name: 'Mixed Kale & Crisp Salad', grams: '160g baby greens, cucumber & radish', allergens: [], kcal: 45, c: 8, p: 3, f: 0, fib: 4, gi: 'Low GI' },
  ],
  weight_gain: [
    { name: 'Rolled Oats & Banana', grams: '70g rolled oats + 1 ripe banana', allergens: [], kcal: 365, c: 71, p: 10, f: 5, fib: 9, gi: 'Medium GI' },
    { name: 'Jeera Brown Rice & Avocado', grams: '180g brown rice + 1/2 avocado', allergens: [], kcal: 335, c: 51, p: 7, f: 12, fib: 8, gi: 'Low GI' },
    { name: 'Whole Wheat Sourdough & Nuts', grams: '2 thick sourdough slices + 20g almonds', allergens: ['gluten', 'tree nuts'], kcal: 350, c: 48, p: 12, f: 12, fib: 6, gi: 'Medium GI' },
    { name: 'Roasted Sweet Potato Mash', grams: '220g sweet potato + 1 tbsp olive oil', allergens: [], kcal: 310, c: 45, p: 4, f: 14, fib: 7, gi: 'Low GI' },
    { name: 'Coconut Cream Quinoa Bowl', grams: '180g quinoa + 2 tbsp light coconut cream', allergens: [], kcal: 315, c: 41, p: 9, f: 12, fib: 6, gi: 'Low GI' },
  ],
  gym_workout: [
    { name: 'Brown Basmati Rice', grams: '160g steamed brown basmati rice', allergens: [], kcal: 190, c: 39, p: 4, f: 2, fib: 3, gi: 'Low GI' },
    { name: 'Baked Sweet Potato', grams: '180g roasted sweet potato cubes', allergens: [], kcal: 165, c: 37, p: 3, f: 0, fib: 5, gi: 'Low GI' },
    { name: 'Whole Grain Buckwheat Soba', grams: '140g cooked buckwheat noodles', allergens: ['gluten'], kcal: 155, c: 31, p: 6, f: 0, fib: 3, gi: 'Low GI' },
    { name: 'Black Bean & Corn Quinoa', grams: '150g quinoa & black bean mix', allergens: [], kcal: 195, c: 34, p: 8, f: 2, fib: 7, gi: 'Low GI' },
    { name: 'Whole Wheat Phulka Trio', grams: '2.5 whole-wheat chapatis (100g)', allergens: ['gluten', 'wheat'], kcal: 245, c: 48, p: 8, f: 2, fib: 7, gi: 'Low GI' },
  ],
  homemade_swap: [
    { name: 'Air-Fried Potato Wedges', grams: '160g skin-on wedges with rosemary', allergens: [], kcal: 145, c: 31, p: 4, f: 1, fib: 4, gi: 'Medium GI' },
    { name: 'Whole-Wheat Thin Lavash Wrap', grams: '1 baked whole-grain lavash wrap', allergens: ['gluten', 'wheat'], kcal: 160, c: 29, p: 6, f: 2, fib: 5, gi: 'Low GI' },
    { name: 'Crisp Ragi & Oat Crust', grams: '90g baked ragi-oat flatbread', allergens: [], kcal: 185, c: 33, p: 5, f: 3, fib: 6, gi: 'Low GI' },
    { name: 'Lettuce & Rice Paper Rolls', grams: '3 fresh vegetable rice-paper rolls', allergens: [], kcal: 130, c: 27, p: 3, f: 1, fib: 3, gi: 'Medium GI' },
    { name: 'Oatmeal Crusted Skillet Base', grams: '70g savory spiced oat pancake', allergens: [], kcal: 225, c: 39, p: 8, f: 4, fib: 6, gi: 'Low GI' },
  ],
  skin_glow: [
    { name: 'Ruby Beetroot & Chia Base', grams: '100g roasted beetroot + 1 tbsp soaked chia', allergens: [], kcal: 105, c: 15, p: 4, f: 4, fib: 6, gi: 'Low GI' },
    { name: 'Pomegranate & Spinach Salad', grams: '120g baby spinach + 60g pomegranate arils', allergens: [], kcal: 85, c: 16, p: 4, f: 1, fib: 5, gi: 'Low GI' },
    { name: 'Matcha Berry Flax Bowl', grams: '100g blueberries + 1 tbsp ground flaxseed', allergens: [], kcal: 110, c: 17, p: 3, f: 4, fib: 6, gi: 'Low GI' },
    { name: 'Avocado & Citrus Greens', grams: '1/2 avocado + orange segments + arugula', allergens: [], kcal: 165, c: 12, p: 3, f: 12, fib: 6, gi: 'Low GI' },
    { name: 'Red Pepper & Walnut Quinoa', grams: '110g quinoa + 4 crushed walnuts', allergens: ['tree nuts'], kcal: 210, c: 22, p: 6, f: 11, fib: 5, gi: 'Low GI' },
  ],
  diabetic: [
    { name: 'Barley & Methi Porridge', grams: '140g cooked pearl barley with fenugreek', allergens: ['gluten'], kcal: 155, c: 32, p: 4, f: 1, fib: 6, gi: 'Low GI' },
    { name: 'Green Moong Chilla Crepe', grams: '2 crisp green moong crepes (130g)', allergens: [], kcal: 165, c: 25, p: 11, f: 2, fib: 6, gi: 'Low GI' },
    { name: 'Raw Cucumber-Cabbage Slaw', grams: '200g crunchy slaw + 1 tsp flax oil', allergens: [], kcal: 80, c: 8, p: 3, f: 4, fib: 4, gi: 'Low GI' },
    { name: 'Steamed Foxtail Millet', grams: '130g cooked foxtail millet', allergens: [], kcal: 155, c: 30, p: 4, f: 2, fib: 4, gi: 'Low GI' },
    { name: 'Zucchini & Broccoli Sauté', grams: '200g tender-crisp green veggies', allergens: [], kcal: 65, c: 11, p: 4, f: 1, fib: 5, gi: 'Low GI' },
  ],
  post_pregnancy: [
    { name: 'Soft Moong Dal Khichdi', grams: '180g warm moong-rice khichdi + 1 tsp ghee', allergens: ['dairy'], kcal: 225, c: 34, p: 9, f: 6, fib: 5, gi: 'Low GI' },
    { name: 'Warm Ragi Calcium Porridge', grams: '170g sprouted finger millet porridge', allergens: [], kcal: 195, c: 38, p: 6, f: 2, fib: 5, gi: 'Low GI' },
    { name: 'Fennel & Oat Lactation Bowl', grams: '60g rolled oats + 1 tbsp toasted sesame', allergens: ['sesame'], kcal: 270, c: 41, p: 9, f: 8, fib: 7, gi: 'Low GI' },
    { name: 'Moringa & Sweet Potato Mash', grams: '170g sweet potato + moringa leaves', allergens: [], kcal: 175, c: 36, p: 5, f: 1, fib: 6, gi: 'Low GI' },
    { name: 'Soft Dalia Broken Wheat', grams: '170g warm vegetable broken-wheat porridge', allergens: ['gluten', 'wheat'], kcal: 185, c: 35, p: 6, f: 2, fib: 6, gi: 'Low GI' },
  ],
};

const FLAVORS: FlavorTemplate[] = [
  {
    cuisine: 'Indian',
    style: 'Tandoori Masala & Mint',
    veggie: '80g bell peppers, spinach & red onion',
    finisher: '1 tbsp mint-coriander chutney + fresh lemon',
    prepMethod: 'Pan-char with cumin, turmeric, and ginger-garlic paste',
    extraSodium: 240,
    extraSugar: 1,
  },
  {
    cuisine: 'Indian',
    style: 'South Indian Curry-Leaf & Sambar Spice',
    veggie: '90g drumstick, okra & cherry tomatoes',
    finisher: 'Mustard-seed curry leaf tempering + fresh coriander',
    prepMethod: 'Simmer gently with roasted sambar spices and asafoetida',
    extraSodium: 210,
    extraSugar: 1,
  },
  {
    cuisine: 'Mediterranean',
    style: 'Santorini Lemon Oregano Olive',
    veggie: '90g Kalamata olives, cucumber & vine tomatoes',
    finisher: '1 tbsp extra-virgin olive oil + oregano + lemon zest',
    prepMethod: 'Roast lightly with garlic, dried oregano, and cracked pepper',
    extraSodium: 220,
    extraSugar: 2,
  },
  {
    cuisine: 'East Asian',
    style: 'Tokyo Ginger Sesame Tamari',
    veggie: '95g bok choy, steamed broccoli & shredded carrots',
    finisher: '1 tsp toasted sesame oil + low-sodium tamari + scallions',
    prepMethod: 'Flash-sear in a hot wok with grated ginger and garlic',
    extraSodium: 290,
    extraSugar: 2,
  },
  {
    cuisine: 'East Asian',
    style: 'Seoul Kimchi & Gochujang Herb',
    veggie: '85g probiotic kimchi, zucchini & shiitake mushrooms',
    finisher: 'Toasted sesame seeds + sliced spring onion',
    prepMethod: 'Warm gently to preserve live probiotic cultures and crunch',
    extraSodium: 320,
    extraSugar: 2,
  },
  {
    cuisine: 'Americas',
    style: 'Oaxaca Cumin-Lime Fajita',
    veggie: '95g charred tricolor peppers, corn & romaine',
    finisher: 'Fresh tomato pico de gallo + cilantro + lime wedge',
    prepMethod: 'Sear with smoked paprika, cumin, and fresh lime juice',
    extraSodium: 210,
    extraSugar: 2,
  },
  {
    cuisine: 'Middle Eastern',
    style: 'Levant Sumac, Tahini & Parsley',
    veggie: '90g roasted eggplant, tomatoes & crisp radish',
    finisher: '1 tbsp lemon-tahini drizzle + sumac + flat-leaf parsley',
    prepMethod: 'Bake or grill with coriander seed, cumin, and warm garlic',
    extraSodium: 230,
    extraSugar: 1,
  },
  {
    cuisine: 'European',
    style: 'Tuscan Garlic Basil & Tomato',
    veggie: '95g zucchini, artichoke hearts & crushed San Marzano tomato',
    finisher: 'Fresh sweet basil + 1 tsp cold-pressed olive oil',
    prepMethod: 'Simmer in fragrant crushed tomato, rosemary, and roasted garlic',
    extraSodium: 195,
    extraSugar: 3,
  },
];

const CATEGORY_TARGETS: Array<{
  category: RecipeCategory;
  count: number;
  tag: string;
  image?: string;
}> = [
  { category: 'weight_loss', count: 85, tag: 'High-satiety calorie deficit · Fiber & lean protein', image: GENERATED_IMAGES.weightLoss },
  { category: 'weight_gain', count: 80, tag: 'Clean calorie surplus · Nutrient-dense bulk', image: GENERATED_IMAGES.heroBowl },
  { category: 'gym_workout', count: 90, tag: 'Strength & muscle recovery · Optimal amino profile', image: GENERATED_IMAGES.heroBowl },
  { category: 'homemade_swap', count: 75, tag: 'Zero trans-fat home swap · 60% fewer empty calories' },
  { category: 'skin_glow', count: 70, tag: 'Blood circulation & collagen · Antioxidant rich', image: GENERATED_IMAGES.skinGlow },
  { category: 'diabetic', count: 70, tag: 'Low-GI glycemic control · Blunts post-meal spikes', image: GENERATED_IMAGES.weightLoss },
  { category: 'post_pregnancy', count: 65, tag: 'Postpartum iron, calcium & lactation nourishment', image: GENERATED_IMAGES.postpartum },
];

const EXTRA_VARIATIONS = [
  'Skillet Bowl',
  'Warm Salad Plate',
  'Power Meal Prep',
  'Bistro Style',
  'Home Kitchen Edition',
  'Quick 15-Min Plate',
];

function generate500PlusRecipes(): RichRecipe[] {
  const normalizedFlagships: RichRecipe[] = [
    ...INTERNATIONAL_RECIPES,
    ...CURATED_RECIPES.map((r) => ({
      ...r,
      cuisine: (r.id.includes('salmon') || r.id.includes('chickpea')
        ? 'Mediterranean'
        : 'Indian') as CuisineType,
      giLevel: (r.category === 'weight_gain' ? 'Medium GI' : 'Low GI') as RichRecipe['giLevel'],
      micronutrients:
        r.category === 'skin_glow'
          ? 'Nitrates, Vitamin C, Polyphenols'
          : r.category === 'post_pregnancy'
          ? 'Iron, Calcium, Folate, Omega-3'
          : 'Fiber, Magnesium, B-Vitamins',
      sugarG: r.category === 'weight_gain' ? 16 : 4,
      sodiumMg: 360,
    })),
  ];

  const generated: RichRecipe[] = [];
  const usedTitles = new Set<string>(normalizedFlagships.map((r) => r.title.toLowerCase()));
  let serial = 1;

  for (const cfg of CATEGORY_TARGETS) {
    const bases = BASES_BY_GOAL[cfg.category];
    for (let i = 0; i < cfg.count; i++) {
      const protein = PROTEINS[(i + serial) % PROTEINS.length];
      const base = bases[(i * 3 + serial) % bases.length];
      const flavor = FLAVORS[(i + serial * 2) % FLAVORS.length];
      const varIdx = Math.floor(i / (PROTEINS.length * 1)) % EXTRA_VARIATIONS.length;
      const suffix = i >= PROTEINS.length ? ` · ${EXTRA_VARIATIONS[varIdx]}` : '';

      let title = `${flavor.style} ${protein.name} & ${base.name}${suffix}`;
      if (usedTitles.has(title.toLowerCase())) {
        title = `${flavor.cuisine} ${protein.name} with ${base.name} (#${serial})`;
      }
      usedTitles.add(title.toLowerCase());

      // Adjust calories/macros gently per category so weight_gain is higher kcal and weight_loss stays lean
      const oilKcal = cfg.category === 'weight_gain' ? 110 : cfg.category === 'weight_loss' ? 35 : 55;
      const oilFat = Math.round(oilKcal / 9);
      const calories = Math.round(protein.kcal + base.kcal + 40 + oilKcal);
      const proteinG = Math.round(protein.p + base.p + 2);
      const carbsG = Math.round(protein.c + base.c + 6);
      const fatG = Math.round(protein.f + base.f + oilFat);
      const fiberG = Math.round(protein.fib + base.fib + 3);
      const sugarG = Math.round(
        (cfg.category === 'weight_gain' ? 7 : 3) + flavor.extraSugar
      );
      const sodiumMg = Math.round(
        (cfg.category === 'diabetic' || cfg.category === 'post_pregnancy' ? 190 : 250) +
          flavor.extraSodium
      );

      const mergedAllergens = Array.from(
        new Set([
          ...protein.allergens,
          ...base.allergens,
          ...(flavor.style.includes('Tahini') ? ['sesame'] : []),
          ...(flavor.style.includes('Tamari') ? ['soy'] : []),
        ])
      );

      const prepMinutes = 12 + ((i * 3 + serial) % 14);

      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${title} healthy recipe`
      )}`;

      generated.push({
        id: `cat500-${cfg.category}-${serial}`,
        title,
        category: cfg.category,
        cuisine: flavor.cuisine,
        country:
          flavor.cuisine === 'Indian'
            ? 'India'
            : flavor.cuisine === 'Mediterranean'
            ? 'Greece'
            : flavor.cuisine === 'East Asian'
            ? 'Japan'
            : flavor.cuisine === 'Americas'
            ? 'United States'
            : flavor.cuisine === 'Middle Eastern'
            ? 'Lebanon'
            : 'Italy',
        continent:
          flavor.cuisine === 'Indian' || flavor.cuisine === 'East Asian'
            ? 'Asia'
            : flavor.cuisine === 'Americas'
            ? 'Americas'
            : flavor.cuisine === 'Middle Eastern'
            ? 'Middle East & Africa'
            : 'Europe',
        youtubeUrl: ytUrl,
        dietType: protein.dietType,
        allergens: mergedAllergens,
        prepTime: `${prepMinutes} min`,
        calories,
        proteinG,
        carbsG,
        fatG,
        fiberG,
        sugarG,
        sodiumMg,
        giLevel: base.gi,
        micronutrients: `${protein.micros}, Antioxidants`,
        image: i < 2 ? cfg.image : undefined,
        benefitTag: `${cfg.tag} · ${proteinG}g protein`,
        ingredients: [
          protein.grams,
          base.grams,
          flavor.veggie,
          flavor.finisher,
        ],
        steps: [
          `${flavor.prepMethod} with ${protein.name.toLowerCase()} for 5–7 minutes until tender and aromatic.`,
          `Prepare ${base.name.toLowerCase()} separately so texture stays light and digestible.`,
          `Combine with ${flavor.veggie} and finish with ${flavor.finisher.toLowerCase()}.`,
        ],
      });

      serial++;
    }
  }

  const enrichedFlagships = normalizedFlagships.map((r) => ({
    ...r,
    youtubeUrl:
      r.youtubeUrl ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${r.title} healthy recipe`)}`,
  }));

  return [...enrichedFlagships, ...WORLD_COUNTRY_RECIPES_250, ...generated];
}

export const FULL_RECIPE_CATALOG_500: RichRecipe[] = generate500PlusRecipes();
