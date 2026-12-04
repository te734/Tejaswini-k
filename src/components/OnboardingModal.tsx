import React, { useState } from 'react';
import type {
  ActivityLevel,
  DietType,
  DietaryPreference,
  GoalType,
  LanguageCode,
  Profile,
  User,
} from '../types';
import { calculateBMI } from '../data/nutritionData';
import { t } from '../i18n/translations';

interface OnboardingModalProps {
  user: User;
  profile: Profile;
  token: string;
  language: LanguageCode;
  onComplete: (user: User, profile: Profile) => void;
}

const COMMON_ALLERGIES = ['Peanuts', 'Tree Nuts', 'Dairy', 'Gluten', 'Soy', 'Eggs', 'Fish', 'Shellfish', 'Sesame'];

export function OnboardingModal({
  user,
  profile,
  token,
  language,
  onComplete,
}: OnboardingModalProps) {
  const [gender, setGender] = useState<'male' | 'female'>(profile.gender || 'female');
  const [age, setAge] = useState(profile.age || 28);
  const [weightKg, setWeightKg] = useState(profile.weight_kg || 64);
  const [heightCm, setHeightCm] = useState(profile.height_cm || 165);
  const [goal, setGoal] = useState<GoalType>(profile.goal || 'weight_loss');
  const [activity, setActivity] = useState<ActivityLevel>(profile.activity_level || 'moderate');
  const [dietType, setDietType] = useState<DietType>(profile.diet_type || 'vegetarian');
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    profile.dietary_preference || 'balanced'
  );
  const [foodAllergies, setFoodAllergies] = useState(profile.food_allergies || '');
  const [lightBreakfast, setLightBreakfast] = useState(
    profile.light_breakfast_pref || 'Warm lemon water, 6 soaked almonds & 2 dates'
  );
  const [morningBreakfast, setMorningBreakfast] = useState(
    profile.morning_breakfast_pref || 'Vegetable oats / moong dal chilla with green tea'
  );
  const [lunch, setLunch] = useState(
    profile.lunch_pref || '2 multigrain rotis or brown rice, dal, grilled protein & salad'
  );
  const [eveningSnack, setEveningSnack] = useState(
    profile.evening_snack_pref || 'Roasted chickpeas or makhana with herbal tea'
  );
  const [dinnerPref, setDinnerPref] = useState(
    profile.dinner_pref || 'Light vegetable soup, grilled paneer/fish or moong khichdi'
  );
  const [isDiabetic, setIsDiabetic] = useState(Boolean(profile.is_diabetic));
  const [isPostPregnancy, setIsPostPregnancy] = useState(Boolean(profile.is_post_pregnancy));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleAllergy(item: string) {
    const parts = foodAllergies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === item.toLowerCase());
    const next = exists
      ? parts.filter((p) => p.toLowerCase() !== item.toLowerCase())
      : [...parts, item];
    setFoodAllergies(next.join(', '));
  }

  const str = t(language);
  const bmiPreview = calculateBMI(weightKg, heightCm);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gender,
          age,
          weight_kg: weightKg,
          height_cm: heightCm,
          goal,
          activity_level: activity,
          diet_type: dietType,
          dietary_preference: dietaryPreference,
          food_allergies: foodAllergies,
          light_breakfast_pref: lightBreakfast,
          morning_breakfast_pref: morningBreakfast,
          lunch_pref: lunch,
          evening_snack_pref: eveningSnack,
          dinner_pref: dinnerPref,
          is_diabetic: isDiabetic,
          is_post_pregnancy: isPostPregnancy,
          onboarding_complete: 1,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save profile.');
        return;
      }
      onComplete(data.user, data.profile);
    } catch {
      setError('Failed to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8F6] py-6 px-4 sm:px-6 flex items-start justify-center">
      <div className="w-full max-w-3xl bg-white border border-[#DCE5DF] rounded-3xl p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-sm font-medium text-[#0D7A52]">
            {str.welcomeUser}, {user.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111C16] mt-1">
            Personalize your NutriVision profile
          </h1>
          <p className="text-sm text-[#52655A] mt-1">
            Tell us your body metrics, fitness goal, activity level, and daily meal routine so we can calculate your BMI and generate weekly, monthly, and yearly plans.
          </p>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Gender & Basic Biometrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3C5044] mb-1.5">Gender</label>
              <div className="grid grid-cols-2 gap-2">
                {(['female', 'male'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors capitalize ${
                      gender === g
                        ? 'bg-[#0D7A52] text-white border-[#0D7A52]'
                        : 'bg-[#FBFDFB] text-[#24352B] border-[#D4DFD7]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="ob-age" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                Age (years)
              </label>
              <input
                id="ob-age"
                type="number"
                min={10}
                max={105}
                required
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="ob-weight" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                Weight (kg)
              </label>
              <input
                id="ob-weight"
                type="number"
                step="0.1"
                min={25}
                max={280}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="ob-height" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                Height (cm)
              </label>
              <input
                id="ob-height"
                type="number"
                min={90}
                max={240}
                required
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Live BMI Preview */}
          <div className="p-4 rounded-2xl bg-[#F1F6F2] border border-[#DCE5DF] flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#52655A]">{str.bmiTitle} Preview</span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-mono text-2xl font-bold text-[#111C16] tabular-nums">
                  {bmiPreview.bmi}
                </span>
                <span className="text-sm font-semibold text-[#0D7A52]">{bmiPreview.category}</span>
              </div>
            </div>
            <div className="text-xs text-[#52655A] font-mono tabular-nums">
              Healthy Weight Range: {bmiPreview.healthyMinKg}–{bmiPreview.healthyMaxKg} kg
            </div>
          </div>

          {/* Goal & Activity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ob-goal" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                Primary Health Goal
              </label>
              <select
                id="ob-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value as GoalType)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm text-[#111C16]"
              >
                <option value="weight_loss">Weight Loss & Fat Burn</option>
                <option value="weight_gain">Healthy Weight Gain</option>
                <option value="muscle_gain">Gym Muscle & Strength Gain</option>
                <option value="maintenance">Balanced Maintenance</option>
                <option value="diabetic_care">Diabetic Blood Sugar Control</option>
                <option value="post_pregnancy">Post-Pregnancy Recovery</option>
                <option value="skin_glow">Skin Glow & Blood Circulation</option>
              </select>
            </div>

            <div>
              <label htmlFor="ob-activity" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                Daily Activity Level
              </label>
              <select
                id="ob-activity"
                value={activity}
                onChange={(e) => setActivity(e.target.value as ActivityLevel)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm text-[#111C16]"
              >
                <option value="sedentary">Sedentary (Desk work, little exercise)</option>
                <option value="light">Lightly Active (1–3 walks/workouts weekly)</option>
                <option value="moderate">Moderate (3–5 workouts weekly)</option>
                <option value="very_active">Very Active (6–7 intense sessions weekly)</option>
                <option value="athlete">Athlete / Physical Job</option>
              </select>
            </div>
          </div>

          {/* Food Preferences & Allergies */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                  Food Preference (Veg / Non-Veg)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'vegetarian', label: 'Vegetarian' },
                      { value: 'non_vegetarian', label: 'Non-Veg' },
                      { value: 'eggetarian', label: 'Eggetarian' },
                      { value: 'vegan', label: 'Vegan' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDietType(opt.value)}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        dietType === opt.value
                          ? 'bg-[#0D7A52] text-white border-[#0D7A52]'
                          : 'bg-[#FBFDFB] text-[#24352B] border-[#D4DFD7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ob-diet-pref" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                  Dietary Preference
                </label>
                <select
                  id="ob-diet-pref"
                  value={dietaryPreference}
                  onChange={(e) => setDietaryPreference(e.target.value as DietaryPreference)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm text-[#111C16]"
                >
                  <option value="balanced">Balanced Whole Foods</option>
                  <option value="high_protein">High Protein</option>
                  <option value="low_carb">Low Carb</option>
                  <option value="low_gi">Low Glycemic (Blood Sugar Friendly)</option>
                  <option value="gluten_free">Gluten Free</option>
                  <option value="dairy_free">Dairy Free</option>
                  <option value="mediterranean">Mediterranean</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ob-allergies" className="block text-xs font-semibold text-[#3C5044] mb-1.5">
                Food Allergies (Select or type to flag allergens in meals & scans)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {COMMON_ALLERGIES.map((allergy) => {
                  const selected = foodAllergies.toLowerCase().includes(allergy.toLowerCase());
                  return (
                    <button
                      key={allergy}
                      type="button"
                      onClick={() => toggleAllergy(allergy)}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium border cursor-pointer ${
                        selected
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-[#FBFDFB] text-[#3C5044] border-[#D4DFD7]'
                      }`}
                    >
                      {allergy}
                    </button>
                  );
                })}
              </div>
              <input
                id="ob-allergies"
                type="text"
                value={foodAllergies}
                onChange={(e) => setFoodAllergies(e.target.value)}
                placeholder="e.g., Peanuts, Dairy, Gluten (leave blank if none)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
              />
            </div>
          </div>

          {/* Specialized Health Modes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#DCE5DF] bg-[#FBFDFB] cursor-pointer min-h-[48px]">
              <input
                type="checkbox"
                checked={isDiabetic}
                onChange={(e) => setIsDiabetic(e.target.checked)}
                className="w-4 h-4 accent-[#0D7A52]"
              />
              <div>
                <p className="text-sm font-semibold text-[#111C16]">Diabetic Diet Care</p>
                <p className="text-xs text-[#52655A]">Low-GI alerts & glucose tracking</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#DCE5DF] bg-[#FBFDFB] cursor-pointer min-h-[48px]">
              <input
                type="checkbox"
                checked={isPostPregnancy}
                onChange={(e) => setIsPostPregnancy(e.target.checked)}
                className="w-4 h-4 accent-[#0D7A52]"
              />
              <div>
                <p className="text-sm font-semibold text-[#111C16]">Post-Pregnancy Care</p>
                <p className="text-xs text-[#52655A]">Postpartum recovery & lactation recipes</p>
              </div>
            </label>
          </div>

          {/* Meal Preferences */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#111C16]">
              Your Usual Daily Meals (Breakfast, Lunch, Snacks & Dinner)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-lb" className="block text-xs font-medium text-[#52655A] mb-1">
                  {str.lightBreakfast}
                </label>
                <input
                  id="ob-lb"
                  type="text"
                  value={lightBreakfast}
                  onChange={(e) => setLightBreakfast(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-mb" className="block text-xs font-medium text-[#52655A] mb-1">
                  {str.morningBreakfast}
                </label>
                <input
                  id="ob-mb"
                  type="text"
                  value={morningBreakfast}
                  onChange={(e) => setMorningBreakfast(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-lunch" className="block text-xs font-medium text-[#52655A] mb-1">
                  {str.lunch}
                </label>
                <input
                  id="ob-lunch"
                  type="text"
                  value={lunch}
                  onChange={(e) => setLunch(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-snack" className="block text-xs font-medium text-[#52655A] mb-1">
                  {str.eveningSnack}
                </label>
                <input
                  id="ob-snack"
                  type="text"
                  value={eveningSnack}
                  onChange={(e) => setEveningSnack(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ob-dinner" className="block text-xs font-medium text-[#52655A] mb-1">
                  {str.dinner}
                </label>
                <input
                  id="ob-dinner"
                  type="text"
                  value={dinnerPref}
                  onChange={(e) => setDinnerPref(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4DFD7] bg-[#FBFDFB] text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#0D7A52] hover:bg-[#0A6241] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {saving ? 'Saving Profile...' : str.saveProfile}
          </button>
        </form>
      </div>
    </div>
  );
}
