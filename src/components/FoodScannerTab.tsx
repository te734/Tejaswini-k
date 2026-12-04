import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChefHat,
  Info,
  MessageCircle,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { FoodScanAnalysis, LanguageCode, MealSlot, Profile } from '../types';
import {
  findAllergenMatches,
} from '../data/nutritionData';
import {
  GLOBAL_FOOD_DATABASE,
  type GlobalFoodItem,
} from '../data/internationalLibrary';
import { t } from '../i18n/translations';

interface FoodScannerTabProps {
  token: string;
  profile: Profile;
  language: LanguageCode;
  selectedDate: string;
  onMealLogged: () => Promise<void>;
}

interface AssistantReply {
  answer: string;
  keyNutrients?: string[];
  pairingSuggestions?: string[];
  healthierAlternatives?: string[];
  allergyCheck?: string;
}

export function FoodScannerTab({
  token,
  profile,
  language,
  selectedDate,
  onMealLogged,
}: FoodScannerTabProps) {
  const str = t(language);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [subMode, setSubMode] = useState<'scan' | 'indian_db' | 'assistant'>('scan');

  // Scanner state
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [description, setDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<FoodScanAnalysis | null>(null);
  const [logSlot, setLogSlot] = useState<MealSlot>('lunch');
  const [loggedSuccess, setLoggedSuccess] = useState(false);

  // Indian & International food database state
  const [indianQuery, setIndianQuery] = useState('');
  const [dbRegionFilter, setDbRegionFilter] = useState<'All' | 'Indian' | 'International'>('All');
  const [indianLogSlot, setIndianLogSlot] = useState<MealSlot>('morning_breakfast');
  const [loggedIndianIds, setLoggedIndianIds] = useState<Record<string, boolean>>({});

  // AI Nutrition Assistant state
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState('');
  const [assistantHistory, setAssistantHistory] = useState<
    Array<{ question: string; reply: AssistantReply }>
  >([]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setLoggedSuccess(false);
    setMimeType(file.type || 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setImagePreview(result);
      const base64Part = result.split(',')[1] || '';
      setImageBase64(base64Part);
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!imageBase64 && !description.trim()) {
      setError('Please upload/snap a meal photo or type what you are eating.');
      return;
    }

    setAnalyzing(true);
    setError('');
    setLoggedSuccess(false);
    try {
      const res = await fetch('/api/ai/scan-food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageBase64: imageBase64 || undefined,
          mimeType: imageBase64 ? mimeType : undefined,
          description: description.trim() || undefined,
          language,
          logDate: selectedDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not analyze food.');
        return;
      }
      setAnalysis(data.analysis);
    } catch {
      setError('Network error during food vision scan.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleLogScannedFood() {
    if (!analysis) return;
    const res = await fetch('/api/meals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        log_date: selectedDate,
        meal_slot: logSlot,
        food_name: analysis.foodName,
        weight_grams: analysis.estimatedWeightGrams,
        calories: analysis.calories,
        protein_g: analysis.proteinG,
        carbs_g: analysis.carbsG,
        fat_g: analysis.fatG,
        fiber_g: analysis.fiberG,
        is_junk: analysis.isJunkFood,
        missing_nutrients: analysis.missingNutrients,
        source: 'scan',
      }),
    });
    if (res.ok) {
      setLoggedSuccess(true);
      await onMealLogged();
    }
  }

  async function handleLogIndianDish(dish: GlobalFoodItem) {
    const res = await fetch('/api/meals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        log_date: selectedDate,
        meal_slot: indianLogSlot,
        food_name: `${dish.name} (${dish.portionLabel})`,
        weight_grams: dish.weightGrams,
        calories: dish.calories,
        protein_g: dish.proteinG,
        carbs_g: dish.carbsG,
        fat_g: dish.fatG,
        fiber_g: dish.fiberG,
        is_junk: dish.highSugarOrSalt === 'high_sugar',
        source: 'indian_db',
      }),
    });
    if (res.ok) {
      setLoggedIndianIds((prev) => ({ ...prev, [dish.id]: true }));
      await onMealLogged();
    }
  }

  async function askAssistant(questionText: string) {
    const q = questionText.trim();
    if (!q) return;
    setAssistantLoading(true);
    setAssistantError('');
    try {
      const mealContext = analysis
        ? `Last scanned plate: ${analysis.foodName} (${analysis.calories} kcal, ${analysis.proteinG}g protein, ${analysis.carbsG}g carbs, ${analysis.fatG}g fat, ${analysis.fiberG}g fiber). Items: ${(analysis.detectedItems || []).map((i) => i.name).join(', ')}`
        : description.trim() || 'Indian & global everyday meals';

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: q,
          mealContext,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAssistantError(data.error || 'Could not reach AI Nutrition Assistant.');
        return;
      }
      setAssistantHistory((prev) => [{ question: q, reply: data.reply }, ...prev]);
      setAssistantQuestion('');
    } catch {
      setAssistantError('Network error reaching AI Nutrition Assistant.');
    } finally {
      setAssistantLoading(false);
    }
  }

  const filteredIndianFoods = GLOBAL_FOOD_DATABASE.filter((item) => {
    const matchesRegion = dbRegionFilter === 'All' || item.region === dbRegionFilter;
    if (!matchesRegion) return false;
    const q = indianQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.region.toLowerCase().includes(q) ||
      item.keyMicronutrients.toLowerCase().includes(q) ||
      item.benefit.toLowerCase().includes(q) ||
      item.healthierCombo.toLowerCase().includes(q)
    );
  });

  // Compute local allergy safety match in addition to AI detection
  const scanAllergyText = analysis
    ? `${analysis.foodName} ${(analysis.detectedItems || []).map((i) => i.name).join(' ')}`
    : '';
  const localMatchedAllergens = findAllergenMatches(scanAllergyText, profile.food_allergies || '');
  const combinedAllergens = Array.from(
    new Set([...(analysis?.matchedAllergens || []), ...localMatchedAllergens])
  );

  const highSugarFlag = Boolean(analysis?.isHighSugar || (analysis && analysis.sugarG >= 15));
  const highSaltFlag = Boolean(analysis?.isHighSalt || (analysis?.sodiumMg && analysis.sodiumMg >= 600));

  return (
    <div className="space-y-6">
      {/* Sub-mode switcher: AI Plate Scanner | Indian Food Database | AI Nutrition Assistant */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#EAEFEA] rounded-2xl">
        {[
          { id: 'scan', label: str.navScan, icon: Camera },
          { id: 'indian_db', label: str.foodDatabaseTitle, icon: Search },
          { id: 'assistant', label: str.aiAssistantTitle, icon: MessageCircle },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubMode(tab.id as typeof subMode)}
              className={`flex-1 min-w-[140px] min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                subMode === tab.id ? 'bg-white text-[#111C16] shadow-xs' : 'text-[#52655A]'
              }`}
            >
              <Icon className="w-4 h-4 text-[#0D7A52]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* MODE 1: AI Food Scanner */}
      {subMode === 'scan' && (
        <>
          <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#111C16]">{str.scanFoodTitle}</h1>
              <p className="text-sm text-[#52655A] mt-1">{str.scanFoodSubtitle}</p>
            </div>

            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div className="md:col-span-5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-52 rounded-2xl border-2 border-dashed border-[#C7D6CB] hover:border-[#0D7A52] bg-[#F7FAF7] flex flex-col items-center justify-center gap-2 overflow-hidden transition-colors cursor-pointer"
                  >
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Meal preview for AI analysis"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-[#E7F2EB] text-[#0D7A52] flex items-center justify-center">
                          <Camera className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold text-[#111C16]">Take Photo or Upload Meal</p>
                        <p className="text-xs text-[#52655A] flex items-center gap-1">
                          <Upload className="w-3.5 h-3.5" />
                          JPG, PNG or Camera capture
                        </p>
                      </>
                    )}
                  </button>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview(null);
                        setImageBase64(null);
                      }}
                      className="mt-2 text-xs font-medium text-[#52655A] hover:text-[#111C16]"
                    >
                      Clear photo
                    </button>
                  )}
                </div>

                <div className="md:col-span-7 flex flex-col justify-between gap-3">
                  <div>
                    <label htmlFor="scan-desc" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                      Optional Meal Description / Multi-Item Plate Context
                    </label>
                    <textarea
                      id="scan-desc"
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g., 2 masala dosas with sambar and coconut chutney, or 2 chapatis, yellow dal, steamed rice & curd..."
                      className="w-full p-3.5 rounded-2xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm text-[#111C16] focus:outline-none focus:ring-2 focus:ring-[#0D7A52]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      '2 steamed idlis, sambar, coconut chutney & boiled egg',
                      '2 chapatis, dal tadka, steamed rice & fresh curd',
                      'Double cheeseburger, salted fries & cola',
                    ].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setDescription(sample)}
                        className="min-h-[36px] px-3 py-1 rounded-xl bg-[#EFF4F0] hover:bg-[#E1EAE3] text-xs font-medium text-[#24352B] cursor-pointer"
                      >
                        Try: {sample}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={analyzing}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{analyzing ? 'Analyzing Plate with NutriVision AI...' : str.analyzeFoodBtn}</span>
                  </button>
                </div>
              </div>
            </form>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                {error}
              </div>
            )}
          </section>

          {/* AI Analysis Output */}
          {analysis && (
            <div className="space-y-6">
              {/* Allergy Alert Banner */}
              {(combinedAllergens.length > 0 || analysis.allergyAlert) && (
                <section
                  role="alert"
                  className="bg-rose-50 border border-rose-300 rounded-3xl p-5 flex items-start gap-4"
                >
                  <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-display text-base font-bold text-rose-900">
                      Food Allergy Warning {combinedAllergens.length > 0 ? `(${combinedAllergens.join(', ')})` : ''}
                    </h2>
                    <p className="text-sm text-rose-800">
                      {analysis.allergyAlert ||
                        `This meal may contain ingredients matching your allergy profile (${combinedAllergens.join(', ')}). Review carefully before eating.`}
                    </p>
                  </div>
                </section>
              )}

              {/* Junk Food Warning Banner */}
              {analysis.isJunkFood && (
                <section
                  role="alert"
                  className="bg-rose-50 border border-rose-300 rounded-3xl p-5 sm:p-6 flex items-start gap-4"
                >
                  <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-rose-900">
                      {str.junkWarningTitle}
                    </h2>
                    <p className="text-sm text-rose-800 leading-relaxed">
                      {analysis.junkFoodWarning ||
                        'This food appears ultra-processed, deep-fried, or high in refined sugar/trans fats. Try the homemade recipe or healthy online food app swap below instead.'}
                    </p>
                  </div>
                </section>
              )}

              {/* High Sugar or High Salt Highlight */}
              {(highSugarFlag || highSaltFlag || analysis.highSugarOrSaltAlert) && (
                <section className="bg-amber-50 border border-amber-300 rounded-3xl p-4 sm:p-5 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-amber-950">
                      {highSugarFlag && highSaltFlag
                        ? 'High Sugar & High Salt Alert'
                        : highSugarFlag
                        ? 'High Sugar Food Highlight'
                        : 'High Salt / Sodium Highlight'}
                    </h2>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      {analysis.highSugarOrSaltAlert ||
                        `Estimated ${Math.round(analysis.sugarG || 0)}g sugar and ${Math.round(analysis.sodiumMg || 0)}mg sodium. Balance with extra water, potassium-rich greens, and unsweetened fiber.`}
                    </p>
                  </div>
                </section>
              )}

              {/* Recognition, Portion Estimation & Macro Breakdown */}
              <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#52655A]">
                      Recognized Plate · Glycemic Impact: {analysis.glycemicImpact}
                      {analysis.portionDescription ? ` · ${analysis.portionDescription}` : ''}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#111C16] mt-0.5">
                      {analysis.foodName}
                    </h2>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-2xl font-bold text-[#0D7A52]">{Math.round(analysis.calories)} kcal</p>
                    <p className="text-xs text-[#52655A]">
                      Est. Portion Weight: {Math.round(analysis.estimatedWeightGrams)} g
                    </p>
                  </div>
                </div>

                {/* Macro Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  {[
                    { label: 'Protein', val: `${Math.round(analysis.proteinG)} g` },
                    { label: 'Carbs', val: `${Math.round(analysis.carbsG)} g` },
                    { label: 'Total Fat', val: `${Math.round(analysis.fatG)} g` },
                    { label: 'Fibre', val: `${Math.round(analysis.fiberG)} g` },
                    { label: 'Sugar', val: `${Math.round(analysis.sugarG)} g`, warn: highSugarFlag },
                    { label: 'Sodium', val: `${Math.round(analysis.sodiumMg || 0)} mg`, warn: highSaltFlag },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`p-3 rounded-2xl border ${
                        m.warn ? 'bg-amber-50 border-amber-300' : 'bg-[#F6F9F6] border-[#E4ECE6]'
                      }`}
                    >
                      <p className="text-xs text-[#52655A]">{m.label}</p>
                      <p className="font-mono text-lg font-bold text-[#111C16] tabular-nums mt-0.5">{m.val}</p>
                    </div>
                  ))}
                </div>

                {/* Explicit Image-Based Estimation Disclaimer */}
                <div className="p-3 rounded-2xl bg-[#F4F7F4] border border-[#DCE5DF] flex items-start gap-2.5 text-xs text-[#3C5044]">
                  <Info className="w-4 h-4 text-[#0D7A52] shrink-0 mt-0.5" />
                  <span>
                    {analysis.estimationDisclaimer ||
                      'Note: Image-based portion quantities and nutritional values are approximate AI estimates and are not exact lab measurements.'}
                  </span>
                </div>

                {/* Multi-Item Plate Breakdown */}
                {analysis.detectedItems?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#111C16]">
                      Recognised Plate Items & Portion Weights
                    </h3>
                    <div className="divide-y divide-[#E8EFEA] border-t border-b border-[#E8EFEA]">
                      {analysis.detectedItems.map((item, idx) => (
                        <div key={idx} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-medium text-[#24352B]">{item.name}</span>
                          <span className="font-mono text-xs text-[#52655A] tabular-nums">
                            {Math.round(item.estimatedGrams)} g · {Math.round(item.calories)} kcal
                            {item.proteinG !== undefined ? ` · P ${Math.round(item.proteinG)}g` : ''}
                            {item.carbsG !== undefined ? ` · C ${Math.round(item.carbsG)}g` : ''}
                            {item.fiberG !== undefined ? ` · Fib ${Math.round(item.fiberG)}g` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Nutrition Benefits & Healthier Combinations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.nutritionBenefits && analysis.nutritionBenefits.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#F1F7F3] border border-[#D4E4DA] space-y-2">
                      <h3 className="text-sm font-bold text-[#111C16]">Nutrition Benefits</h3>
                      <ul className="list-disc list-inside text-xs text-[#24352B] space-y-1">
                        {analysis.nutritionBenefits.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {analysis.healthierCombinations && analysis.healthierCombinations.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#F6F9F6] border border-[#DCE5DF] space-y-2">
                      <h3 className="text-sm font-bold text-[#111C16]">Healthier Food Combinations</h3>
                      <ul className="list-disc list-inside text-xs text-[#24352B] space-y-1">
                        {analysis.healthierCombinations.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Missing Nutrients */}
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <h3 className="text-sm font-bold text-amber-950">{str.missingNutrientsTitle}</h3>
                  <ul className="list-disc list-inside text-sm text-amber-900 space-y-1">
                    {(analysis.missingNutrients || []).map((n, idx) => (
                      <li key={idx}>{n}</li>
                    ))}
                  </ul>
                  {analysis.nutritionFixTip && (
                    <p className="text-xs font-medium text-amber-950 pt-1 border-t border-amber-200">
                      Nutrition Tip: {analysis.nutritionFixTip}
                    </p>
                  )}
                </div>

                {/* Log & Ask Assistant Actions */}
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <select
                    value={logSlot}
                    onChange={(e) => setLogSlot(e.target.value as MealSlot)}
                    aria-label="Meal slot"
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm font-medium"
                  >
                    <option value="light_breakfast">{str.lightBreakfast}</option>
                    <option value="morning_breakfast">{str.morningBreakfast}</option>
                    <option value="lunch">{str.lunch}</option>
                    <option value="evening_snack">{str.eveningSnack}</option>
                    <option value="dinner">{str.dinner}</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleLogScannedFood}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{loggedSuccess ? 'Logged to Daily History' : `Log to ${selectedDate}`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSubMode('assistant');
                      askAssistant(`What nutrients are in ${analysis.foodName} and what can I eat with it?`);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EFF4F0] hover:bg-[#E1EAE3] text-[#111C16] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#0D7A52]" />
                    <span>Ask AI Assistant About This Meal</span>
                  </button>
                </div>
              </section>

              {/* Homemade Healthy Alternative & Online Food App Recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {analysis.homemadeAlternative?.title && (
                  <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center gap-2 text-[#0D7A52]">
                      <ChefHat className="w-5 h-5" />
                      <h3 className="font-display text-lg font-bold text-[#111C16]">
                        {str.homemadeAltTitle}
                      </h3>
                    </div>
                    <p className="text-base font-semibold text-[#111C16]">
                      {analysis.homemadeAlternative.title}
                    </p>
                    <p className="text-xs text-[#52655A] font-mono tabular-nums">
                      {analysis.homemadeAlternative.prepTime} · {Math.round(analysis.homemadeAlternative.calories || 0)} kcal
                    </p>
                    <div>
                      <p className="text-xs font-semibold text-[#3C5044] mb-1">Ingredients</p>
                      <ul className="list-disc list-inside text-sm text-[#24352B] space-y-1">
                        {(analysis.homemadeAlternative.ingredients || []).map((ing, i) => (
                          <li key={i}>{ing}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#3C5044] mb-1">Preparation</p>
                      <ol className="list-decimal list-inside text-sm text-[#24352B] space-y-1">
                        {(analysis.homemadeAlternative.steps || []).map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>
                  </section>
                )}

                {analysis.onlineOrderHealthyPicks?.length > 0 && (
                  <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-2 text-[#0D7A52]">
                      <ShoppingBag className="w-5 h-5" />
                      <h3 className="font-display text-lg font-bold text-[#111C16]">
                        {str.onlineOrderTitle}
                      </h3>
                    </div>
                    <div className="divide-y divide-[#E8EFEA]">
                      {analysis.onlineOrderHealthyPicks.map((pick, i) => (
                        <div key={i} className="py-3 first:pt-0 last:pb-0 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#52655A]">
                            <span className="font-semibold text-[#0D7A52]">{pick.appName}</span>
                            <span className="font-mono tabular-nums">{Math.round(pick.estimatedCalories)} kcal</span>
                          </div>
                          <p className="text-sm font-semibold text-[#111C16]">{pick.dishName}</p>
                          <p className="text-xs text-[#52655A]">{pick.whyHealthy}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* MODE 2: Indian & International Food Database */}
      {subMode === 'indian_db' && (
        <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#111C16]">{str.foodDatabaseTitle}</h1>
              <p className="text-sm text-[#52655A] mt-0.5">
                Standard portions, glycemic index, micronutrients & healthier pairings for dosa, idli, chapati, rice, sambar, dal, curd, salmon, quinoa, avocado, and more.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#52655A]">Log to:</span>
              <select
                value={indianLogSlot}
                onChange={(e) => setIndianLogSlot(e.target.value as MealSlot)}
                aria-label="Meal slot for food database dish"
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D4DFD7] text-xs font-medium bg-[#FBFDFB]"
              >
                <option value="light_breakfast">{str.lightBreakfast}</option>
                <option value="morning_breakfast">{str.morningBreakfast}</option>
                <option value="lunch">{str.lunch}</option>
                <option value="evening_snack">{str.eveningSnack}</option>
                <option value="dinner">{str.dinner}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={indianQuery}
                onChange={(e) => setIndianQuery(e.target.value)}
                placeholder="Search dosa, idli, chapati, rice, sambar, dal, curd, salmon, quinoa, hummus..."
                className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['All', 'Indian', 'International'] as const).map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setDbRegionFilter(region)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    dbRegionFilter === region
                      ? 'bg-[#0D7A52] text-white'
                      : 'bg-[#F4F7F4] text-[#3C5044] hover:bg-[#E7EFEA]'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredIndianFoods.map((dish) => {
              const allergensMatched = findAllergenMatches(
                `${dish.name} ${dish.allergens.join(' ')}`,
                profile.food_allergies || ''
              );
              return (
                <article
                  key={dish.id}
                  className="p-4 rounded-2xl bg-[#F6F9F6] border border-[#E4ECE6] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#52655A]">
                          {dish.region} · {dish.portionLabel} · {dish.weightGrams} g · {dish.dietType.replace('_', '-')} · {dish.giLevel}
                        </p>
                        <h2 className="font-display text-base font-bold text-[#111C16]">{dish.name}</h2>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#0D7A52] shrink-0 tabular-nums">
                        {dish.calories} kcal
                      </span>
                    </div>

                    <p className="font-mono text-xs text-[#24352B] tabular-nums">
                      P {dish.proteinG}g · C {dish.carbsG}g · F {dish.fatG}g · Fibre {dish.fiberG}g · Sugar {dish.sugarG}g · Na {dish.sodiumMg}mg
                    </p>

                    <p className="text-xs text-[#52655A]">
                      Key Nutrients: {dish.keyMicronutrients}
                    </p>

                    {dish.highSugarOrSalt && (
                      <p className="text-xs font-semibold text-amber-800">
                        {dish.highSugarOrSalt === 'high_sugar'
                          ? 'High Sugar Highlight: Enjoy occasionally or try smaller portion.'
                          : 'Moderate-High Sodium Highlight: Balance with unsalted salad & water.'}
                      </p>
                    )}

                    {allergensMatched.length > 0 && (
                      <p className="text-xs font-semibold text-rose-700">
                        Allergy Alert: Matches {allergensMatched.join(', ')}
                      </p>
                    )}

                    <p className="text-xs text-[#3C5044]">{dish.benefit}</p>
                    <p className="text-xs text-[#0D7A52] font-medium">
                      Healthier Combo: {dish.healthierCombo}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLogIndianDish(dish)}
                    className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {loggedIndianIds[dish.id] ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Logged to {selectedDate}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Log Portion</span>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* MODE 3: AI Nutrition Assistant */}
      {subMode === 'assistant' && (
        <section className="bg-white border border-[#DCE5DF] rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111C16]">AI Nutrition Assistant</h1>
            <p className="text-sm text-[#52655A] mt-1">
              Ask about nutrients, healthier pairings, alternatives, or allergy safety tailored to your {profile.diet_type.replace('_', '-')} profile.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'What nutrients are in this food?',
              'What can I eat with this meal?',
              'What are healthier alternatives?',
              'Suggest a balanced high-protein Indian lunch without my allergens.',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askAssistant(prompt)}
                disabled={assistantLoading}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#EFF4F0] hover:bg-[#E1EAE3] text-xs font-medium text-[#111C16] cursor-pointer text-left"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(assistantQuestion);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={assistantQuestion}
              onChange={(e) => setAssistantQuestion(e.target.value)}
              placeholder="Ask anything: e.g., Is 2 masala dosas good for weight loss or what should I pair it with?"
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
            />
            <button
              type="submit"
              disabled={assistantLoading || !assistantQuestion.trim()}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>{assistantLoading ? 'Thinking...' : 'Ask Assistant'}</span>
            </button>
          </form>

          {assistantError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {assistantError}
            </div>
          )}

          {assistantHistory.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#F6F9F6] border border-[#E4ECE6] text-center text-sm text-[#52655A]">
              Tap any quick question above or type your own question to get personalized guidance.
            </div>
          ) : (
            <div className="space-y-4">
              {assistantHistory.map((item, idx) => (
                <article key={idx} className="p-4 sm:p-5 rounded-2xl bg-[#F6F9F6] border border-[#E4ECE6] space-y-3">
                  <p className="text-xs font-bold text-[#0D7A52]">You asked: {item.question}</p>
                  <p className="text-sm text-[#111C16] leading-relaxed">{item.reply.answer}</p>

                  {item.reply.allergyCheck && (
                    <p className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                      Allergy Check: {item.reply.allergyCheck}
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                    {item.reply.keyNutrients && item.reply.keyNutrients.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-[#DCE5DF]">
                        <p className="text-xs font-semibold text-[#111C16] mb-1">Key Nutrients</p>
                        <ul className="list-disc list-inside text-xs text-[#3C5044] space-y-0.5">
                          {item.reply.keyNutrients.map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {item.reply.pairingSuggestions && item.reply.pairingSuggestions.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-[#DCE5DF]">
                        <p className="text-xs font-semibold text-[#111C16] mb-1">What to Eat With It</p>
                        <ul className="list-disc list-inside text-xs text-[#3C5044] space-y-0.5">
                          {item.reply.pairingSuggestions.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {item.reply.healthierAlternatives && item.reply.healthierAlternatives.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-[#DCE5DF]">
                        <p className="text-xs font-semibold text-[#111C16] mb-1">Healthier Alternatives</p>
                        <ul className="list-disc list-inside text-xs text-[#3C5044] space-y-0.5">
                          {item.reply.healthierAlternatives.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
