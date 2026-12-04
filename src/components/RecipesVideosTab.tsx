import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Globe,
  PlayCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import type { LanguageCode, MealSlot, Profile } from '../types';
import {
  GENERATED_IMAGES,
  findAllergenMatches,
} from '../data/nutritionData';
import {
  FULL_EBOOK_CHAPTERS,
  GLOBAL_FOOD_DATABASE,
  INTERNATIONAL_FOOD_APP_SWAPS,
  INTERNATIONAL_VIDEO_LIBRARY,
  type InternationalVideo,
  type RichRecipe,
} from '../data/internationalLibrary';
import { FULL_RECIPE_CATALOG_500 } from '../data/recipeCatalog500';
import {
  WORLD_COUNTRIES_85,
  WORLD_COUNTRY_RECIPES_250,
  WORLD_COUNTRY_VIDEOS,
} from '../data/worldCountries85';
import { t } from '../i18n/translations';

interface RecipesVideosTabProps {
  token: string;
  profile: Profile;
  language: LanguageCode;
  selectedDate: string;
  onMealLogged: () => Promise<void>;
}

const RECIPES_PER_PAGE = 12;
const EBOOK_RECIPES_PER_PAGE = 10;
const VIDEOS_PER_PAGE = 12;
const COUNTRIES_PER_PAGE = 12;

const ALL_VIDEOS: InternationalVideo[] = [
  ...WORLD_COUNTRY_VIDEOS,
  ...INTERNATIONAL_VIDEO_LIBRARY,
];

const SORTED_COUNTRY_NAMES: string[] = WORLD_COUNTRIES_85.map((c) => c.country).sort((a, b) =>
  a.localeCompare(b)
);

const FEATURED_COUNTRIES = [
  'India',
  'China',
  'Japan',
  'South Korea',
  'Hong Kong',
  'Malaysia',
  'Thailand',
  'Nepal',
  'Saudi Arabia',
  'United States',
  'Canada',
  'Brazil',
  'Argentina',
  'United Kingdom (London)',
  'France',
  'Germany',
  'Finland',
  'Australia',
  'New Zealand',
];

export function RecipesVideosTab({
  token,
  profile,
  language,
  selectedDate,
  onMealLogged,
}: RecipesVideosTabProps) {
  const str = t(language);
  const [subTab, setSubTab] = useState<'recipes' | 'videos' | 'online_apps' | 'ebook'>('recipes');

  // Recipes state (880+ recipes across 109 countries)
  const [recipeSearch, setRecipeSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [continentFilter, setContinentFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [dietFilter, setDietFilter] = useState<string>('all');
  const [allergenSafeOnly, setAllergenSafeOnly] = useState<boolean>(false);
  const [recipePage, setRecipePage] = useState<number>(1);
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(
    FULL_RECIPE_CATALOG_500[0].id
  );
  const [loggedIds, setLoggedIds] = useState<Record<string, boolean>>({});
  const [logSlot, setLogSlot] = useState<MealSlot>('lunch');

  // eBook interactive recipe reader state
  const [ebookSearch, setEbookSearch] = useState('');
  const [ebookCategoryFilter, setEbookCategoryFilter] = useState<string>('all');
  const [ebookCountryFilter, setEbookCountryFilter] = useState<string>('all');
  const [ebookPage, setEbookPage] = useState<number>(1);
  const [expandedEbookId, setExpandedEbookId] = useState<string | null>(null);

  // AI Custom Recipe Generator state
  const [aiRecipeQuery, setAiRecipeQuery] = useState('');
  const [aiRecipeLoading, setAiRecipeLoading] = useState(false);
  const [aiRecipeError, setAiRecipeError] = useState('');
  const [aiGeneratedRecipe, setAiGeneratedRecipe] = useState<{
    title: string;
    cuisine: string;
    prepTime: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    sugarG: number;
    sodiumMg: number;
    giLevel: string;
    micronutrients: string;
    benefitTag: string;
    ingredients: string[];
    steps: string[];
    allergyNote?: string;
  } | null>(null);
  const [aiRecipeLogged, setAiRecipeLogged] = useState(false);

  // Videos state (740+ international & country YouTube videos)
  const [videoSearch, setVideoSearch] = useState('');
  const [videoCategory, setVideoCategory] = useState<'All' | InternationalVideo['category']>('All');
  const [videoCountryFilter, setVideoCountryFilter] = useState<string>('All');
  const [videoRegion, setVideoRegion] = useState<'All' | InternationalVideo['region']>('All');
  const [videoPlatform, setVideoPlatform] = useState<'All' | InternationalVideo['platform']>('All');
  const [videoPage, setVideoPage] = useState(1);

  // Food apps & 109-Country recommendations state
  const [appRegionFilter, setAppRegionFilter] = useState<string>('All');
  const [appGoalFilter, setAppGoalFilter] = useState<string>('All');
  const [countryGuideSearch, setCountryGuideSearch] = useState<string>('');
  const [countryGuideContinent, setCountryGuideContinent] = useState<string>('All');
  const [countryGuidePage, setCountryGuidePage] = useState<number>(1);

  const userDietType = profile.diet_type || 'vegetarian';

  const isRecipeAllowedForDiet = (recipeDiet: RichRecipe['dietType'], targetDiet: string) => {
    if (targetDiet === 'vegan') return recipeDiet === 'vegan';
    if (targetDiet === 'vegetarian') return recipeDiet === 'vegetarian' || recipeDiet === 'vegan';
    if (targetDiet === 'eggetarian') return recipeDiet !== 'non_vegetarian';
    if (targetDiet === 'non_vegetarian') return true;
    return true;
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: FULL_RECIPE_CATALOG_500.length };
    for (const r of FULL_RECIPE_CATALOG_500) {
      counts[r.category] = (counts[r.category] || 0) + 1;
    }
    return counts;
  }, []);

  const recommendedCategoryKey = useMemo(() => {
    if (profile.is_diabetic) return 'diabetic';
    if (profile.is_post_pregnancy) return 'post_pregnancy';
    if (profile.goal === 'muscle_gain') return 'gym_workout';
    if (
      profile.goal === 'weight_loss' ||
      profile.goal === 'weight_gain' ||
      profile.goal === 'skin_glow'
    ) {
      return profile.goal;
    }
    return 'homemade_swap';
  }, [profile.goal, profile.is_diabetic, profile.is_post_pregnancy]);

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return FULL_RECIPE_CATALOG_500.filter((r) => {
      const matchesCat = categoryFilter === 'all' || r.category === categoryFilter;
      const matchesContinent = continentFilter === 'all' || r.continent === continentFilter;
      const matchesCountry = countryFilter === 'all' || r.country === countryFilter;
      const matchesDiet =
        dietFilter === 'all'
          ? true
          : dietFilter === 'my_profile'
          ? isRecipeAllowedForDiet(r.dietType, userDietType)
          : r.dietType === dietFilter;

      if (!matchesCat || !matchesContinent || !matchesCountry || !matchesDiet) return false;

      if (allergenSafeOnly && profile.food_allergies) {
        const hits = findAllergenMatches(
          `${r.title} ${r.allergens.join(' ')} ${r.ingredients.join(' ')}`,
          profile.food_allergies
        );
        if (hits.length > 0) return false;
      }

      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.country || '').toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.benefitTag.toLowerCase().includes(q) ||
        r.micronutrients.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [
    recipeSearch,
    categoryFilter,
    continentFilter,
    countryFilter,
    dietFilter,
    allergenSafeOnly,
    userDietType,
    profile.food_allergies,
  ]);

  const totalRecipePages = Math.max(1, Math.ceil(filteredRecipes.length / RECIPES_PER_PAGE));
  const safeRecipePage = Math.min(recipePage, totalRecipePages);
  const pagedRecipes = filteredRecipes.slice(
    (safeRecipePage - 1) * RECIPES_PER_PAGE,
    safeRecipePage * RECIPES_PER_PAGE
  );

  const filteredEbookRecipes = useMemo(() => {
    const q = ebookSearch.trim().toLowerCase();
    return FULL_RECIPE_CATALOG_500.filter((r) => {
      const matchesCat = ebookCategoryFilter === 'all' || r.category === ebookCategoryFilter;
      const matchesCountry = ebookCountryFilter === 'all' || r.country === ebookCountryFilter;
      if (!matchesCat || !matchesCountry) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.country || '').toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.micronutrients.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [ebookSearch, ebookCategoryFilter, ebookCountryFilter]);

  const totalEbookPages = Math.max(
    1,
    Math.ceil(filteredEbookRecipes.length / EBOOK_RECIPES_PER_PAGE)
  );
  const safeEbookPage = Math.min(ebookPage, totalEbookPages);
  const pagedEbookRecipes = filteredEbookRecipes.slice(
    (safeEbookPage - 1) * EBOOK_RECIPES_PER_PAGE,
    safeEbookPage * EBOOK_RECIPES_PER_PAGE
  );

  const filteredVideos = useMemo(() => {
    const q = videoSearch.trim().toLowerCase();
    return ALL_VIDEOS.filter((v) => {
      const matchesCat = videoCategory === 'All' || v.category === videoCategory;
      const matchesCountry =
        videoCountryFilter === 'All' || v.country === videoCountryFilter;
      const matchesRegion = videoRegion === 'All' || v.region === videoRegion;
      const matchesPlat = videoPlatform === 'All' || v.platform === videoPlatform;
      const matchesSearch =
        !q ||
        v.title.toLowerCase().includes(q) ||
        (v.country || '').toLowerCase().includes(q) ||
        v.creator.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q);
      return matchesCat && matchesCountry && matchesRegion && matchesPlat && matchesSearch;
    });
  }, [videoSearch, videoCategory, videoCountryFilter, videoRegion, videoPlatform]);

  const totalVideoPages = Math.max(1, Math.ceil(filteredVideos.length / VIDEOS_PER_PAGE));
  const safeVideoPage = Math.min(videoPage, totalVideoPages);
  const pagedVideos = filteredVideos.slice(
    (safeVideoPage - 1) * VIDEOS_PER_PAGE,
    safeVideoPage * VIDEOS_PER_PAGE
  );

  const filteredFoodApps = useMemo(() => {
    return INTERNATIONAL_FOOD_APP_SWAPS.filter((s) => {
      const matchesRegion = appRegionFilter === 'All' || s.region === appRegionFilter;
      const matchesGoal = appGoalFilter === 'All' || s.goalTag === appGoalFilter;
      return matchesRegion && matchesGoal;
    });
  }, [appRegionFilter, appGoalFilter]);

  const filteredWorldCountries = useMemo(() => {
    const q = countryGuideSearch.trim().toLowerCase();
    return WORLD_COUNTRIES_85.filter((cp) => {
      const matchesCont =
        countryGuideContinent === 'All' || cp.continent === countryGuideContinent;
      if (!matchesCont) return false;
      if (!q) return true;
      return (
        cp.country.toLowerCase().includes(q) ||
        cp.cuisineLabel.toLowerCase().includes(q) ||
        cp.signatureHealthyFoods.toLowerCase().includes(q) ||
        cp.recommendedOrderPick.toLowerCase().includes(q)
      );
    });
  }, [countryGuideSearch, countryGuideContinent]);

  const totalCountryPages = Math.max(
    1,
    Math.ceil(filteredWorldCountries.length / COUNTRIES_PER_PAGE)
  );
  const safeCountryPage = Math.min(countryGuidePage, totalCountryPages);
  const pagedWorldCountries = filteredWorldCountries.slice(
    (safeCountryPage - 1) * COUNTRIES_PER_PAGE,
    safeCountryPage * COUNTRIES_PER_PAGE
  );

  async function handleLogRecipe(recipe: {
    id: string;
    title: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
  }) {
    const res = await fetch('/api/meals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        log_date: selectedDate,
        meal_slot: logSlot,
        food_name: recipe.title,
        weight_grams: 320,
        calories: recipe.calories,
        protein_g: recipe.proteinG,
        carbs_g: recipe.carbsG,
        fat_g: recipe.fatG,
        fiber_g: recipe.fiberG,
        source: 'recipe',
      }),
    });
    if (res.ok) {
      setLoggedIds((prev) => ({ ...prev, [recipe.id]: true }));
      await onMealLogged();
    }
  }

  async function handleGenerateAiRecipe(e: React.FormEvent) {
    e.preventDefault();
    if (!aiRecipeQuery.trim()) return;
    setAiRecipeLoading(true);
    setAiRecipeError('');
    setAiRecipeLogged(false);
    try {
      const res = await fetch('/api/ai/recipe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: aiRecipeQuery.trim(),
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiRecipeError(data.error || 'Could not generate recipe.');
        return;
      }
      setAiGeneratedRecipe(data.recipe);
    } catch {
      setAiRecipeError('Network error while generating recipe.');
    } finally {
      setAiRecipeLoading(false);
    }
  }

  function handleDownloadEbook() {
    const lines = [
      `# Smart AI NutriVision — ${WORLD_COUNTRIES_85.length} Countries & ${FULL_RECIPE_CATALOG_500.length}-Recipe World eBook`,
      '',
      '## 11 Clinical, Gym & Global Longevity Chapters',
      '',
      ...FULL_EBOOK_CHAPTERS.flatMap((ch) => [
        `### ${ch.chapter}`,
        `*${ch.subtitle}*`,
        '',
        ch.body,
        '',
        `**Featured Recipe:** ${ch.featuredRecipe}`,
        '',
        '---',
        '',
      ]),
      `## ${WORLD_COUNTRIES_85.length} Countries Healthy Food Recommendations & YouTube Video Guides`,
      '',
      ...WORLD_COUNTRIES_85.map(
        (cp) =>
          `- **${cp.country}** (${cp.continent} · ${cp.cuisineLabel}): Eat: ${cp.signatureHealthyFoods} | Smart Order: ${cp.recommendedOrderPick} | YouTube Recipes: ${cp.youtubeRecipeVideoUrl}`
      ),
      '',
      `## Complete ${FULL_RECIPE_CATALOG_500.length} Global & Country-Specific Recipes (${WORLD_COUNTRY_RECIPES_250.length} National Dishes + Goal Plans)`,
      '',
      ...FULL_RECIPE_CATALOG_500.flatMap((r, index) => [
        `### ${index + 1}. ${r.title}`,
        `Country: ${r.country || r.cuisine} | Category: ${r.category.replace('_', ' ')} | Diet: ${r.dietType.replace('_', '-')} | GI: ${r.giLevel} | Prep: ${r.prepTime}`,
        `Nutrition: ${r.calories} kcal | Protein: ${r.proteinG}g | Carbs: ${r.carbsG}g | Fat: ${r.fatG}g | Fiber: ${r.fiberG}g | Sugar: ${r.sugarG}g | Sodium: ${r.sodiumMg}mg`,
        `Micronutrients: ${r.micronutrients}`,
        r.youtubeUrl ? `YouTube Cooking Link: ${r.youtubeUrl}` : '',
        '',
        '**Ingredients:**',
        ...r.ingredients.map((i) => `- ${i}`),
        '',
        '**Steps:**',
        ...r.steps.map((s, idx) => `${idx + 1}. ${s}`),
        '',
      ]),
      '## Indian & International Food Reference Database',
      '',
      ...GLOBAL_FOOD_DATABASE.map(
        (f) =>
          `- **${f.name}** (${f.region} · ${f.portionLabel}, ${f.weightGrams}g): ${f.calories} kcal | P ${f.proteinG}g | C ${f.carbsG}g | F ${f.fatG}g | Fibre ${f.fiberG}g | ${f.giLevel} — ${f.healthierCombo}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Smart-AI-NutriVision-109-Countries-880-Recipes-eBook.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#EAEFEA] rounded-2xl">
        {[
          {
            id: 'recipes',
            label: `${FULL_RECIPE_CATALOG_500.length}+ Recipes (${WORLD_COUNTRIES_85.length} Countries)`,
            icon: Utensils,
          },
          {
            id: 'videos',
            label: `${ALL_VIDEOS.length}+ YouTube & Workout Videos`,
            icon: PlayCircle,
          },
          {
            id: 'online_apps',
            label: `${WORLD_COUNTRIES_85.length} Country Food & App Guides`,
            icon: ShoppingBag,
          },
          {
            id: 'ebook',
            label: `${str.recipeEbookTitle} (${FULL_RECIPE_CATALOG_500.length})`,
            icon: BookOpen,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as typeof subTab)}
              className={`flex-1 min-w-[165px] min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                subTab === item.id ? 'bg-white text-[#111C16] shadow-xs' : 'text-[#52655A]'
              }`}
            >
              <Icon className="w-4 h-4 text-[#0D7A52] shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. 880+ Recipes Across 109 Countries & 7 Goals */}
      {subTab === 'recipes' && (
        <div className="space-y-6">
          {/* Top Overview & Personalized Goal Recommendation Trigger */}
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0D7A52]">
                  {WORLD_COUNTRIES_85.length} Countries · {WORLD_COUNTRY_RECIPES_250.length} National Dishes · {FULL_RECIPE_CATALOG_500.length} Total Recipes
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#111C16] mt-0.5 text-balance">
                  International Recipes Across {WORLD_COUNTRIES_85.length} Countries & All Wellness Goals
                </h1>
                <p className="text-sm text-[#52655A] mt-1">
                  Explore China, India, Japan, South Korea, Hong Kong, Malaysia, Thailand, Nepal, Saudi Arabia, Canada, USA, Brazil, Argentina, UK (London), France, Germany, Finland, Australia, New Zealand & 90 more countries—with YouTube links and Weight Loss, Weight Gain, Gym, Diabetic, Skin Glow, and Postpartum goals.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCategoryFilter(recommendedCategoryKey);
                  setDietFilter('my_profile');
                  setAllergenSafeOnly(Boolean(profile.food_allergies));
                  setRecipePage(1);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Recommended For My Goal</span>
              </button>
            </div>

            {/* Quick Featured Countries Strip */}
            <div className="space-y-1.5 pt-2 border-t border-[#E8EFEA]">
              <p className="text-xs font-semibold text-[#3C5044]">Quick Country Filter ({WORLD_COUNTRIES_85.length} Countries Available)</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCountryFilter('all');
                    setRecipePage(1);
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    countryFilter === 'all'
                      ? 'bg-[#111C16] text-white'
                      : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                  }`}
                >
                  All {WORLD_COUNTRIES_85.length} Countries
                </button>
                {FEATURED_COUNTRIES.map((cName) => (
                  <button
                    key={cName}
                    type="button"
                    onClick={() => {
                      setCountryFilter(cName);
                      setContinentFilter('all');
                      setRecipePage(1);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer ${
                      countryFilter === cName
                        ? 'bg-[#0D7A52] text-white font-semibold'
                        : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                    }`}
                  >
                    {cName === 'United Kingdom (London)' ? 'London / UK' : cName}
                  </button>
                ))}
              </div>
            </div>

            {/* AI International Recipe Generator */}
            <form onSubmit={handleGenerateAiRecipe} className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#E8EFEA]">
              <input
                type="text"
                value={aiRecipeQuery}
                onChange={(e) => setAiRecipeQuery(e.target.value)}
                placeholder="Ask AI Chef for any country recipe (e.g., Authentic Chinese ginger tofu for weight loss, or Brazilian gym recovery bowl)..."
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
              />
              <button
                type="submit"
                disabled={aiRecipeLoading || !aiRecipeQuery.trim()}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#111C16] hover:bg-[#23372C] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{aiRecipeLoading ? 'Creating Recipe...' : 'Generate AI Recipe'}</span>
              </button>
            </form>

            {aiRecipeError && (
              <p className="text-xs text-rose-700 font-medium">{aiRecipeError}</p>
            )}

            {aiGeneratedRecipe && (
              <article className="p-5 rounded-2xl bg-[#F4F8F5] border border-[#CBE0D2] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#52655A]">
                      {aiGeneratedRecipe.cuisine} · {aiGeneratedRecipe.prepTime} · {aiGeneratedRecipe.giLevel} · {aiGeneratedRecipe.benefitTag}
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#111C16] mt-0.5">
                      {aiGeneratedRecipe.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleLogRecipe({
                        id: 'ai-gen',
                        title: aiGeneratedRecipe.title,
                        calories: aiGeneratedRecipe.calories,
                        proteinG: aiGeneratedRecipe.proteinG,
                        carbsG: aiGeneratedRecipe.carbsG,
                        fatG: aiGeneratedRecipe.fatG,
                        fiberG: aiGeneratedRecipe.fiberG,
                      });
                      setAiRecipeLogged(true);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {aiRecipeLogged ? <Check className="w-4 h-4" /> : null}
                    <span>{aiRecipeLogged ? 'Logged to Day' : str.logMeal}</span>
                  </button>
                </div>

                <p className="font-mono text-xs font-semibold text-[#0D7A52] tabular-nums">
                  {Math.round(aiGeneratedRecipe.calories)} kcal · P {Math.round(aiGeneratedRecipe.proteinG)}g · C {Math.round(aiGeneratedRecipe.carbsG)}g · F {Math.round(aiGeneratedRecipe.fatG)}g · Fiber {Math.round(aiGeneratedRecipe.fiberG)}g · Sugar {Math.round(aiGeneratedRecipe.sugarG || 0)}g · Na {Math.round(aiGeneratedRecipe.sodiumMg || 0)}mg
                </p>
                {aiGeneratedRecipe.micronutrients && (
                  <p className="text-xs text-[#3C5044]">
                    Key Micronutrients: {aiGeneratedRecipe.micronutrients}
                  </p>
                )}
                {aiGeneratedRecipe.allergyNote && (
                  <p className="text-xs font-medium text-amber-800">{aiGeneratedRecipe.allergyNote}</p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#DCE8E0] text-xs text-[#24352B]">
                  <div>
                    <p className="font-semibold text-[#111C16] mb-1">Ingredients</p>
                    <ul className="list-disc list-inside space-y-1">
                      {(aiGeneratedRecipe.ingredients || []).map((ing, i) => (
                        <li key={i}>{ing}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#111C16] mb-1">Cooking Steps</p>
                    <ol className="list-decimal list-inside space-y-1">
                      {(aiGeneratedRecipe.steps || []).map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </article>
            )}
          </section>

          {/* Search & Filters Bar */}
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row gap-3 justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={recipeSearch}
                  onChange={(e) => {
                    setRecipeSearch(e.target.value);
                    setRecipePage(1);
                  }}
                  placeholder={`Search ${FULL_RECIPE_CATALOG_500.length} recipes by country (China, Finland, Nepal, Brazil...), dish, or nutrient...`}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={countryFilter}
                  onChange={(e) => {
                    setCountryFilter(e.target.value);
                    setRecipePage(1);
                  }}
                  aria-label="Filter recipes by country"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB] max-w-[210px]"
                >
                  <option value="all">All {WORLD_COUNTRIES_85.length} Countries</option>
                  {SORTED_COUNTRY_NAMES.map((cName) => (
                    <option key={cName} value={cName}>
                      {cName}
                    </option>
                  ))}
                </select>

                <select
                  value={continentFilter}
                  onChange={(e) => {
                    setContinentFilter(e.target.value);
                    setCountryFilter('all');
                    setRecipePage(1);
                  }}
                  aria-label="Filter recipes by continent"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
                >
                  <option value="all">All Continents</option>
                  <option value="Asia">Asia</option>
                  <option value="Europe">Europe</option>
                  <option value="Americas">Americas</option>
                  <option value="Middle East & Africa">Middle East & Africa</option>
                  <option value="Oceania">Oceania</option>
                </select>

                <select
                  value={dietFilter}
                  onChange={(e) => {
                    setDietFilter(e.target.value);
                    setRecipePage(1);
                  }}
                  aria-label="Filter recipes by diet preference"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
                >
                  <option value="all">All Diets</option>
                  <option value="my_profile">Match My Profile ({userDietType.replace('_', '-')})</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="vegan">Vegan</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                </select>

                {profile.food_allergies && (
                  <button
                    type="button"
                    onClick={() => {
                      setAllergenSafeOnly(!allergenSafeOnly);
                      setRecipePage(1);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      allergenSafeOnly
                        ? 'bg-[#0D7A52] text-white border-[#0D7A52]'
                        : 'bg-[#FBFDFB] text-[#3C5044] border-[#D4DFD7]'
                    }`}
                  >
                    {allergenSafeOnly ? 'Allergen-Free Only: ON' : 'Hide My Allergens'}
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#52655A]">Log to:</span>
                  <select
                    value={logSlot}
                    onChange={(e) => setLogSlot(e.target.value as MealSlot)}
                    aria-label="Select meal slot for logging recipes"
                    className="min-h-[44px] px-2.5 py-2 rounded-xl border border-[#D4DFD7] text-xs font-medium bg-[#FBFDFB]"
                  >
                    <option value="light_breakfast">{str.lightBreakfast}</option>
                    <option value="morning_breakfast">{str.morningBreakfast}</option>
                    <option value="lunch">{str.lunch}</option>
                    <option value="evening_snack">{str.eveningSnack}</option>
                    <option value="dinner">{str.dinner}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: `All Goals (${categoryCounts.all || 0})` },
                { key: 'weight_loss', label: `Weight Loss (${categoryCounts.weight_loss || 0})` },
                { key: 'weight_gain', label: `Weight Gain (${categoryCounts.weight_gain || 0})` },
                { key: 'gym_workout', label: `Gym Workout (${categoryCounts.gym_workout || 0})` },
                { key: 'homemade_swap', label: `Homemade Swaps (${categoryCounts.homemade_swap || 0})` },
                { key: 'skin_glow', label: `Skin Glow (${categoryCounts.skin_glow || 0})` },
                { key: 'diabetic', label: `Diabetic (${categoryCounts.diabetic || 0})` },
                { key: 'post_pregnancy', label: `Post-Pregnancy (${categoryCounts.post_pregnancy || 0})` },
              ].map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat.key);
                    setRecipePage(1);
                  }}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat.key
                      ? 'bg-[#0D7A52] text-white'
                      : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <p className="text-xs font-mono text-[#52655A] tabular-nums">
              Showing {pagedRecipes.length} of {filteredRecipes.length} matching recipes · Page {safeRecipePage} of {totalRecipePages}
            </p>
          </section>

          {pagedRecipes.length === 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-3xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111C16]">No recipes matched these filters.</p>
              <button
                type="button"
                onClick={() => {
                  setRecipeSearch('');
                  setCategoryFilter('all');
                  setContinentFilter('all');
                  setCountryFilter('all');
                  setDietFilter('all');
                  setAllergenSafeOnly(false);
                  setRecipePage(1);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] text-white text-xs font-semibold cursor-pointer"
              >
                Reset Recipe Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pagedRecipes.map((rec) => {
                const isExpanded = expandedRecipeId === rec.id;
                const matchedAllergens = findAllergenMatches(
                  `${rec.title} ${rec.allergens.join(' ')} ${rec.ingredients.join(' ')}`,
                  profile.food_allergies || ''
                );
                return (
                  <article
                    key={rec.id}
                    className="bg-white border border-[#DCE5DF] rounded-3xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {rec.image && (
                        <div className="h-48 bg-[#EAEFEA]">
                          <img
                            src={rec.image}
                            alt={rec.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-5 space-y-2.5">
                        <p className="text-xs text-[#52655A] font-medium">
                          {rec.country ? `${rec.country} · ` : ''}{rec.cuisine} · {rec.category.replace('_', ' ')} · {rec.dietType.replace('_', '-')} · {rec.prepTime} · {rec.giLevel}
                        </p>
                        <h2 className="font-display text-lg font-bold text-[#111C16]">{rec.title}</h2>
                        <p className="text-xs text-[#3C5044]">{rec.benefitTag}</p>
                        <p className="font-mono text-xs text-[#0D7A52] font-semibold tabular-nums">
                          {rec.calories} kcal · P {rec.proteinG}g · C {rec.carbsG}g · F {rec.fatG}g · Fiber {rec.fiberG}g · Sugar {rec.sugarG}g · Na {rec.sodiumMg}mg
                        </p>
                        <p className="text-xs text-[#52655A]">
                          Micronutrients: {rec.micronutrients}
                        </p>

                        {matchedAllergens.length > 0 && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                            <span>
                              Allergy Alert: Contains {matchedAllergens.join(', ')} (from your allergy profile).
                            </span>
                          </div>
                        )}

                        {isExpanded && (
                          <div className="pt-3 border-t border-[#E8EFEA] space-y-3 text-xs text-[#24352B]">
                            <div>
                              <p className="font-semibold text-[#111C16] mb-1">Ingredients</p>
                              <ul className="list-disc list-inside space-y-1">
                                {rec.ingredients.map((ing, i) => (
                                  <li key={i}>{ing}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <p className="font-semibold text-[#111C16] mb-1">Cooking Steps</p>
                              <ol className="list-decimal list-inside space-y-1">
                                {rec.steps.map((st, i) => (
                                  <li key={i}>{st}</li>
                                ))}
                              </ol>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedRecipeId(isExpanded ? null : rec.id)}
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#F4F7F4] hover:bg-[#E7EFEA] text-xs font-semibold text-[#111C16] cursor-pointer whitespace-nowrap"
                      >
                        {isExpanded ? 'Hide Method' : 'Ingredients & Steps'}
                      </button>
                      {rec.youtubeUrl && (
                        <a
                          href={rec.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111C16] hover:bg-[#23372C] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>YouTube</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleLogRecipe(rec)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {loggedIds[rec.id] ? <Check className="w-3.5 h-3.5" /> : null}
                        <span>{loggedIds[rec.id] ? 'Logged' : str.logMeal}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Recipe Pagination Controls */}
          <div className="flex items-center justify-between bg-white border border-[#DCE5DF] rounded-2xl p-3">
            <button
              type="button"
              disabled={safeRecipePage <= 1}
              onClick={() => setRecipePage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F7F4] hover:bg-[#E7EFEA] disabled:opacity-40 text-xs font-semibold text-[#111C16] flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-mono font-semibold text-[#111C16] tabular-nums">
              Page {safeRecipePage} / {totalRecipePages} ({filteredRecipes.length} recipes)
            </span>

            <button
              type="button"
              disabled={safeRecipePage >= totalRecipePages}
              onClick={() => setRecipePage((p) => Math.min(totalRecipePages, p + 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. 740+ International & 109-Country YouTube Workout & Recipe Videos */}
      {subTab === 'videos' && (
        <div className="space-y-6">
          <section className="bg-white border border-[#DCE5DF] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 h-56 lg:h-auto bg-[#EAEFEA]">
              <img
                src={GENERATED_IMAGES.gymWorkout}
                alt="Gym strength workout training with kettlebell in sunlit studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-center space-y-3">
              <p className="text-xs font-semibold text-[#0D7A52]">
                {ALL_VIDEOS.length} International & {WORLD_COUNTRIES_85.length}-Country YouTube & Social Videos
              </p>
              <h2 className="font-display text-2xl font-bold text-[#111C16]">
                World Cuisine Cooking, Weight Loss, Weight Gain & Gym Workout Videos
              </h2>
              <p className="text-sm text-[#52655A]">
                Direct YouTube recipe tutorials and fitness/nutrition playlists for all {WORLD_COUNTRIES_85.length} countries including China, India, Japan, South Korea, Canada, Brazil, Argentina, UK, France, Germany, Finland, Saudi Arabia, Nepal, Australia & New Zealand.
              </p>
              <div className="grid grid-cols-3 gap-3 pt-1 font-mono tabular-nums text-xs">
                <div>
                  <p className="font-bold text-[#111C16] text-base">{WORLD_COUNTRIES_85.length}</p>
                  <p className="text-[#52655A]">Countries Covered</p>
                </div>
                <div>
                  <p className="font-bold text-[#111C16] text-base">210+</p>
                  <p className="text-[#52655A]">Workout & Goal</p>
                </div>
                <div>
                  <p className="font-bold text-[#111C16] text-base">310+</p>
                  <p className="text-[#52655A]">YouTube Recipes</p>
                </div>
              </div>
            </div>
          </section>

          {/* Search & Multi-Filters */}
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={videoSearch}
                  onChange={(e) => {
                    setVideoSearch(e.target.value);
                    setVideoPage(1);
                  }}
                  placeholder="Search country, workout, recipe..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={videoCountryFilter}
                  onChange={(e) => {
                    setVideoCountryFilter(e.target.value);
                    setVideoPage(1);
                  }}
                  aria-label="Filter videos by country"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
                >
                  <option value="All">All {WORLD_COUNTRIES_85.length} Countries</option>
                  {SORTED_COUNTRY_NAMES.map((cName) => (
                    <option key={cName} value={cName}>
                      {cName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={videoRegion}
                  onChange={(e) => {
                    setVideoRegion(e.target.value as typeof videoRegion);
                    setVideoPage(1);
                  }}
                  aria-label="Filter videos by region"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
                >
                  <option value="All">All Regions</option>
                  <option value="Global">Global</option>
                  <option value="India">India & South Asia</option>
                  <option value="USA & UK">USA, UK, Canada & Oceania</option>
                  <option value="Mediterranean">Mediterranean</option>
                  <option value="East Asia">East & SE Asia</option>
                  <option value="Middle East">Middle East & Africa</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={videoPlatform}
                  onChange={(e) => {
                    setVideoPlatform(e.target.value as typeof videoPlatform);
                    setVideoPage(1);
                  }}
                  aria-label="Filter videos by platform"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
                >
                  <option value="All">All Platforms</option>
                  <option value="YouTube">YouTube</option>
                  <option value="YouTube Shorts">YouTube Shorts</option>
                  <option value="Instagram Reels">Instagram Reels</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'All',
                  'Weight Loss',
                  'Weight Gain',
                  'Gym Workout',
                  'Healthy Recipes',
                  'Diabetic & Postpartum',
                  'Skin & Cycle',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setVideoCategory(cat);
                    setVideoPage(1);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    videoCategory === cat
                      ? 'bg-[#0D7A52] text-white'
                      : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <p className="text-xs font-mono text-[#52655A] tabular-nums">
              Showing {pagedVideos.length} of {filteredVideos.length} matching videos · Page {safeVideoPage} of {totalVideoPages}
            </p>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pagedVideos.map((vid) => (
              <article
                key={vid.id}
                className="bg-white border border-[#DCE5DF] rounded-3xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#52655A] font-medium">
                    {vid.platform} · {vid.country ? `${vid.country} · ` : ''}{vid.category} ·{' '}
                    <span className="font-mono tabular-nums">{vid.duration}</span>
                  </p>
                  <h3 className="font-display text-base font-bold text-[#111C16] leading-snug">
                    {vid.title}
                  </h3>
                  <p className="text-xs text-[#52655A]">
                    {vid.creator} · {vid.level}
                  </p>
                  <ul className="list-disc list-inside text-xs text-[#24352B] space-y-1 pt-1">
                    {vid.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>

                <a
                  href={vid.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#111C16] hover:bg-[#23372C] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Watch on {vid.platform}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </article>
            ))}
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between bg-white border border-[#DCE5DF] rounded-2xl p-3">
            <button
              type="button"
              disabled={safeVideoPage <= 1}
              onClick={() => setVideoPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F7F4] hover:bg-[#E7EFEA] disabled:opacity-40 text-xs font-semibold text-[#111C16] flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-mono font-semibold text-[#111C16] tabular-nums">
              Page {safeVideoPage} / {totalVideoPages} ({filteredVideos.length} videos)
            </span>

            <button
              type="button"
              disabled={safeVideoPage >= totalVideoPages}
              onClick={() => setVideoPage((p) => Math.min(totalVideoPages, p + 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. International Online Food Apps & 109-Country Food Recommendations */}
      {subTab === 'online_apps' && (
        <div className="space-y-6">
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#0D7A52] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Global Delivery Ordering Matrix
              </p>
              <h2 className="font-display text-xl font-bold text-[#111C16] mt-0.5">
                International Online Food App Recommendations
              </h2>
              <p className="text-sm text-[#52655A] mt-1">
                Smart protein-rich, low-oil swaps on Swiggy, Zomato, Uber Eats, DoorDash, Deliveroo, Talabat, Careem, GrabFood & Foodpanda.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['All', 'India', 'USA & Canada', 'UK & Europe', 'Middle East', 'Asia-Pacific'].map(
                  (region) => (
                    <button
                      key={region}
                      type="button"
                      onClick={() => setAppRegionFilter(region)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        appRegionFilter === region
                          ? 'bg-[#0D7A52] text-white'
                          : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                      }`}
                    >
                      {region === 'All' ? 'All Regions' : region}
                    </button>
                  )
                )}
              </div>

              <select
                value={appGoalFilter}
                onChange={(e) => setAppGoalFilter(e.target.value)}
                aria-label="Filter food apps by goal"
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
              >
                <option value="All">All Goals</option>
                <option value="Weight Loss">Weight Loss</option>
                <option value="Weight Gain">Weight Gain</option>
                <option value="Gym High-Protein">Gym High-Protein</option>
                <option value="Diabetic Low-GI">Diabetic Low-GI</option>
                <option value="Skin Glow">Skin Glow</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFoodApps.map((swap) => (
                <div
                  key={swap.id}
                  className="p-4 rounded-2xl bg-[#F6F9F6] border border-[#E4ECE6] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0D7A52]">
                      {swap.region} · {swap.appName}
                    </span>
                    <span className="font-mono text-[#111C16] tabular-nums shrink-0">
                      {swap.estimatedCalories} kcal · {swap.proteinG}g protein
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#52655A]">
                    {swap.cravingType} · {swap.goalTag}
                  </p>
                  <div className="text-xs space-y-1.5 pt-1 border-t border-[#E4ECE6]">
                    <p className="text-rose-700">
                      <span className="font-semibold">Skip:</span> {swap.avoidOrder}
                    </p>
                    <p className="text-[#0D7A52]">
                      <span className="font-semibold">Order Instead:</span> {swap.orderInstead}
                    </p>
                    <p className="text-[#3C5044]">
                      <span className="font-semibold">Note to Restaurant:</span> {swap.customizationTip}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 109 Countries Healthy Food Recommendation Directory */}
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0D7A52]">
                  {WORLD_COUNTRIES_85.length} Countries Nutrition & Restaurant Directory
                </p>
                <h2 className="font-display text-xl font-bold text-[#111C16]">
                  Country-by-Country Healthy Food Recommendations & YouTube Links
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['All', 'Asia', 'Europe', 'Americas', 'Middle East & Africa', 'Oceania'].map(
                  (cont) => (
                    <button
                      key={cont}
                      type="button"
                      onClick={() => {
                        setCountryGuideContinent(cont);
                        setCountryGuidePage(1);
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        countryGuideContinent === cont
                          ? 'bg-[#0D7A52] text-white'
                          : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                      }`}
                    >
                      {cont}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={countryGuideSearch}
                onChange={(e) => {
                  setCountryGuideSearch(e.target.value);
                  setCountryGuidePage(1);
                }}
                placeholder="Search any of 109 countries: China, Canada, Brazil, Japan, Hong Kong, Finland, Saudi Arabia, Nepal, Thailand, Australia..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pagedWorldCountries.map((cp) => (
                <article
                  key={cp.country}
                  className="p-4 rounded-2xl bg-[#F6F9F6] border border-[#E4ECE6] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[#52655A] font-medium">
                      {cp.continent} · {cp.cuisineLabel}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#111C16]">{cp.country}</h3>
                    <p className="text-xs text-[#24352B]">
                      <span className="font-semibold text-[#111C16]">Healthy Staples:</span>{' '}
                      {cp.signatureHealthyFoods}
                    </p>
                    <p className="text-xs text-[#0D7A52]">
                      <span className="font-semibold">Smart Order:</span> {cp.recommendedOrderPick}
                    </p>
                    <p className="text-xs text-rose-700">
                      <span className="font-semibold">Skip:</span> {cp.avoidOrderPick}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E4ECE6]">
                    <button
                      type="button"
                      onClick={() => {
                        setCountryFilter(cp.country);
                        setCategoryFilter('all');
                        setContinentFilter('all');
                        setRecipePage(1);
                        setSubTab('recipes');
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      View {cp.dishes.length} Recipes
                    </button>
                    <a
                      href={cp.youtubeRecipeVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#111C16] hover:bg-[#23372C] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>YouTube Recipes</span>
                    </a>
                    <a
                      href={cp.youtubeWorkoutNutritionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#D4DFD7] text-[#111C16] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Diet & Fitness</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safeCountryPage <= 1}
                onClick={() => setCountryGuidePage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F7F4] hover:bg-[#E7EFEA] disabled:opacity-40 text-xs font-semibold text-[#111C16] flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-mono font-semibold text-[#111C16] tabular-nums">
                Page {safeCountryPage} / {totalCountryPages} ({filteredWorldCountries.length} countries)
              </span>

              <button
                type="button"
                disabled={safeCountryPage >= totalCountryPages}
                onClick={() => setCountryGuidePage((p) => Math.min(totalCountryPages, p + 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* 4. Expanded 11-Chapter + 880+ Recipe & 109-Country eBook */}
      {subTab === 'ebook' && (
        <div className="space-y-6">
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0D7A52]">
                  11-Chapter World Nutrition Handbook · {FULL_RECIPE_CATALOG_500.length} Recipes · {WORLD_COUNTRIES_85.length} Countries
                </p>
                <h2 className="font-display text-2xl font-bold text-[#111C16] mt-0.5">
                  {str.recipeEbookTitle}
                </h2>
                <p className="text-xs text-[#52655A] mt-1">
                  Includes {FULL_EBOOK_CHAPTERS.length} full chapters, {WORLD_COUNTRY_RECIPES_250.length} country-specific dishes across {WORLD_COUNTRIES_85.length} nations, plus Weight Loss, Weight Gain, Gym, Skin Glow, Diabetic & Postpartum recipes ({FULL_RECIPE_CATALOG_500.length} total recipes).
                </p>
              </div>

              <div className="flex flex-wrap gap-2 no-print">
                <button
                  type="button"
                  onClick={handleDownloadEbook}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download {FULL_RECIPE_CATALOG_500.length}-Recipe eBook (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F7F4] border border-[#D4DFD7] text-[#111C16] text-xs font-semibold cursor-pointer"
                >
                  Print / Save PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FULL_EBOOK_CHAPTERS.map((ch) => (
                <article
                  key={ch.chapter}
                  className="p-5 rounded-2xl bg-[#F6F9F6] border border-[#E4ECE6] space-y-2"
                >
                  <h3 className="font-display text-base font-bold text-[#111C16]">{ch.chapter}</h3>
                  <p className="text-xs font-semibold text-[#0D7A52]">{ch.subtitle}</p>
                  <p className="text-sm text-[#24352B] leading-relaxed">{ch.body}</p>
                  <p className="text-xs font-medium text-[#3C5044] pt-2 border-t border-[#E4ECE6]">
                    Featured Recipe: {ch.featuredRecipe}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive eBook Recipe Index & Reader (880+ Recipes across 109 Countries) */}
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0D7A52]">
                  eBook Recipe Compendium · {WORLD_COUNTRIES_85.length} Countries · {FULL_RECIPE_CATALOG_500.length} Recipes
                </p>
                <h3 className="font-display text-xl font-bold text-[#111C16]">
                  Read & Browse All {FULL_RECIPE_CATALOG_500.length} eBook & Country Recipes
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={ebookCountryFilter}
                  onChange={(e) => {
                    setEbookCountryFilter(e.target.value);
                    setEbookPage(1);
                  }}
                  aria-label="Filter eBook recipes by country"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB] max-w-[210px]"
                >
                  <option value="all">All {WORLD_COUNTRIES_85.length} Countries</option>
                  {SORTED_COUNTRY_NAMES.map((cName) => (
                    <option key={cName} value={cName}>
                      {cName}
                    </option>
                  ))}
                </select>

                <select
                  value={ebookCategoryFilter}
                  onChange={(e) => {
                    setEbookCategoryFilter(e.target.value);
                    setEbookPage(1);
                  }}
                  aria-label="Filter eBook recipes by category"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DFD7] text-xs font-semibold bg-[#FBFDFB]"
                >
                  <option value="all">All 7 Goals ({FULL_RECIPE_CATALOG_500.length})</option>
                  <option value="weight_loss">Weight Loss ({categoryCounts.weight_loss})</option>
                  <option value="weight_gain">Weight Gain ({categoryCounts.weight_gain})</option>
                  <option value="gym_workout">Gym Workout ({categoryCounts.gym_workout})</option>
                  <option value="homemade_swap">Homemade Swaps ({categoryCounts.homemade_swap})</option>
                  <option value="skin_glow">Skin Glow ({categoryCounts.skin_glow})</option>
                  <option value="diabetic">Diabetic ({categoryCounts.diabetic})</option>
                  <option value="post_pregnancy">Post-Pregnancy ({categoryCounts.post_pregnancy})</option>
                </select>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ebookSearch}
                onChange={(e) => {
                  setEbookSearch(e.target.value);
                  setEbookPage(1);
                }}
                placeholder="Search any country or recipe inside the eBook (China, Brazil, Finland, Nepal, India, Japan...)..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
              />
            </div>

            <div className="divide-y divide-[#E8EFEA] border-t border-b border-[#E8EFEA]">
              {pagedEbookRecipes.map((rec, idx) => {
                const recipeNum = (safeEbookPage - 1) * EBOOK_RECIPES_PER_PAGE + idx + 1;
                const isOpen = expandedEbookId === rec.id;
                return (
                  <article key={rec.id} className="py-4 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#52655A] font-medium">
                          Recipe #{recipeNum} · {rec.country || rec.cuisine} · {rec.category.replace('_', ' ')} · {rec.dietType.replace('_', '-')} · {rec.giLevel}
                        </p>
                        <h4 className="font-display text-base font-bold text-[#111C16]">
                          {rec.title}
                        </h4>
                        <p className="font-mono text-xs text-[#0D7A52] tabular-nums mt-0.5">
                          {rec.calories} kcal · P {rec.proteinG}g · C {rec.carbsG}g · F {rec.fatG}g · Fiber {rec.fiberG}g · {rec.prepTime}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedEbookId(isOpen ? null : rec.id)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F4F7F4] hover:bg-[#E7EFEA] text-xs font-semibold text-[#111C16] cursor-pointer"
                        >
                          {isOpen ? 'Hide Details' : 'Read Recipe'}
                        </button>
                        {rec.youtubeUrl && (
                          <a
                            href={rec.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#111C16] hover:bg-[#23372C] text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>YouTube</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleLogRecipe(rec)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold cursor-pointer"
                        >
                          {loggedIds[rec.id] ? 'Logged' : str.logMeal}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#24352B] bg-[#F8FAF8] p-4 rounded-2xl">
                        <div>
                          <p className="font-semibold text-[#111C16] mb-1">Ingredients</p>
                          <ul className="list-disc list-inside space-y-1">
                            {rec.ingredients.map((ing, i) => (
                              <li key={i}>{ing}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-[#111C16] mb-1">Preparation Steps</p>
                          <ol className="list-decimal list-inside space-y-1">
                            {rec.steps.map((st, i) => (
                              <li key={i}>{st}</li>
                            ))}
                          </ol>
                          <p className="mt-2 text-[#52655A]">
                            Micronutrients: {rec.micronutrients}
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* eBook Pagination Controls */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safeEbookPage <= 1}
                onClick={() => setEbookPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F7F4] hover:bg-[#E7EFEA] disabled:opacity-40 text-xs font-semibold text-[#111C16] flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-mono font-semibold text-[#111C16] tabular-nums">
                Page {safeEbookPage} / {totalEbookPages} ({filteredEbookRecipes.length} eBook recipes)
              </span>

              <button
                type="button"
                disabled={safeEbookPage >= totalEbookPages}
                onClick={() => setEbookPage((p) => Math.min(totalEbookPages, p + 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
