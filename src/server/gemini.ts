import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  es: 'Spanish',
  fr: 'French',
  ar: 'Arabic',
  zh: 'Mandarin Chinese',
  ja: 'Japanese',
  de: 'German',
};

export function resolveLanguageName(code: string): string {
  return LANGUAGE_NAMES[code] || 'English';
}

export interface ScanFoodInput {
  imageBase64?: string;
  mimeType?: string;
  description?: string;
  language: string;
  userGoal?: string;
  dietType?: string;
  dietaryPreference?: string;
  foodAllergies?: string;
  isDiabetic?: boolean;
  isPostPregnancy?: boolean;
}

export async function analyzeFoodWithGemini(input: ScanFoodInput) {
  const ai = getAiClient();
  const langName = resolveLanguageName(input.language);

  const systemInstruction = `You are Smart AI NutriVision, an expert clinical nutritionist and computer-vision food analyst specializing in both Indian and global cuisines (including dosa, idli, chapati, rice, sambar, dal, curd, poha, upma, paneer dishes, biryanis, curries, bowls, and fast food).
Analyze the provided meal (image and/or description). Identify MULTIPLE individual food items on the plate if more than one item is present.
Respond strictly in JSON matching the requested schema.
Write all human-readable text fields in ${langName}.
Include:
- Realistic portion weight estimation in grams (and portionDescription like "2 medium idlis + 1 bowl sambar") plus per-item macros.
- Explicit estimationDisclaimer stating clearly that image-based portion and nutritional values are approximate estimates and not exact.
- Food health analysis: nutritionBenefits (2-3 concrete benefits), highlight high sugar (isHighSugar=true if sugar > 15g or sugary drink/dessert) or high salt/sodium (isHighSalt=true if sodium > 600mg or salty fried/pickled/fast food) with a clear highSugarOrSaltAlert.
- Suggest 2-3 practical healthierCombinations (e.g., pairing carbs with dal, curd, boiled egg, or fiber salad).
- Flag ultra-processed, deep-fried, fast-food, sugary sodas, pastries, chips, or high-trans-fat foods as isJunkFood = true with a clear, supportive junkFoodWarning.
- Check ingredients against the user's food allergies (${input.foodAllergies || 'none'}). If any potential allergen matches, list it in matchedAllergens and explain clearly in allergyAlert.
- Respect user diet type (${input.dietType || 'vegetarian'}) and dietary preference (${input.dietaryPreference || 'balanced'}) when creating homemadeAlternative and 3 onlineOrderHealthyPicks (e.g. Swiggy, Zomato, Uber Eats, DoorDash).
User context: Goal=${input.userGoal || 'general_wellness'}, Diabetic=${Boolean(input.isDiabetic)}, PostPregnancy=${Boolean(input.isPostPregnancy)}.`;

  const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
  if (input.imageBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.imageBase64.startsWith('data:') ? 'image/jpeg' : input.mimeType,
        data: input.imageBase64,
      },
    });
  }
  parts.push({
    text: input.description?.trim()
      ? `Analyze this meal: ${input.description.trim()}. Identify every item on the plate, estimate portion quantity/weight in grams, calories, protein, carbs, fat, fiber, sugar, sodium, nutrition benefits, high sugar/salt alerts, healthier food combinations, allergy flags, missing nutrients, junk food status, homemade healthy recipe alternative, and online food app recommendations.`
      : 'Identify every food item visible on this plate (including Indian dishes like dosa, idli, chapati, rice, sambar, dal, curd if present), estimate portion quantity/weight in grams, calories, protein, carbs, fat, fiber, sugar, sodium, nutrition benefits, high sugar/salt alerts, healthier food combinations, allergy flags, missing nutrients, junk food status, homemade healthy recipe alternative, and online food app recommendations.',
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          foodName: { type: Type.STRING },
          portionDescription: { type: Type.STRING },
          detectedItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                estimatedGrams: { type: Type.NUMBER },
                calories: { type: Type.NUMBER },
                proteinG: { type: Type.NUMBER },
                carbsG: { type: Type.NUMBER },
                fatG: { type: Type.NUMBER },
                fiberG: { type: Type.NUMBER },
              },
            },
          },
          estimatedWeightGrams: { type: Type.NUMBER },
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          fiberG: { type: Type.NUMBER },
          sugarG: { type: Type.NUMBER },
          sodiumMg: { type: Type.NUMBER },
          isHighSugar: { type: Type.BOOLEAN },
          isHighSalt: { type: Type.BOOLEAN },
          highSugarOrSaltAlert: { type: Type.STRING },
          nutritionBenefits: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          healthierCombinations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          matchedAllergens: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          allergyAlert: { type: Type.STRING },
          estimationDisclaimer: { type: Type.STRING },
          glycemicImpact: { type: Type.STRING },
          isJunkFood: { type: Type.BOOLEAN },
          junkFoodWarning: { type: Type.STRING },
          missingNutrients: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          nutritionFixTip: { type: Type.STRING },
          homemadeAlternative: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              prepTime: { type: Type.STRING },
              calories: { type: Type.NUMBER },
              ingredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
          onlineOrderHealthyPicks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                appName: { type: Type.STRING },
                dishName: { type: Type.STRING },
                whyHealthy: { type: Type.STRING },
                estimatedCalories: { type: Type.NUMBER },
              },
            },
          },
        },
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export async function estimateFoodWeightWithGemini(foodQuery: string, language: string) {
  const ai = getAiClient();
  const langName = resolveLanguageName(language);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Estimate realistic portion weight in grams and nutritional breakdown for: "${foodQuery}". Respond in ${langName}.`,
    config: {
      systemInstruction: `You are a food weight and nutrition estimator well-versed in Indian and global meals. Return clean JSON in ${langName}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          foodName: { type: Type.STRING },
          estimatedWeightGrams: { type: Type.NUMBER },
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          fiberG: { type: Type.NUMBER },
          isJunkFood: { type: Type.BOOLEAN },
          missingNutrients: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export async function generatePersonalPlanWithGemini(profile: Record<string, unknown>, language: string) {
  const ai = getAiClient();
  const langName = resolveLanguageName(language);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Create a personalized weekly meal planner (Monday-Sunday with breakfast, lunch, snacks, dinner), monthly plan, and yearly health roadmap for this user profile: ${JSON.stringify(profile)}. Strictly respect diet_type (${String(profile.diet_type || 'vegetarian')}), dietary_preference (${String(profile.dietary_preference || 'balanced')}), and strictly EXCLUDE or flag food_allergies (${String(profile.food_allergies || 'none')}). Write all content in ${langName}.`,
    config: {
      systemInstruction: `You are Smart AI NutriVision planner. Build realistic Weekly, Monthly, and Yearly plans tailored to gender, age, weight, height, BMI, goal, activity level, veg/non-veg preference, dietary preference, food allergies, and meal routine (Light Breakfast, Morning Breakfast, Lunch, Evening Snacks, Dinner). Return JSON in ${langName}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          dailyMealBlueprint: {
            type: Type.OBJECT,
            properties: {
              lightBreakfast: { type: Type.STRING },
              morningBreakfast: { type: Type.STRING },
              lunch: { type: Type.STRING },
              eveningSnacks: { type: Type.STRING },
              dinner: { type: Type.STRING },
            },
          },
          weeklyPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                focus: { type: Type.STRING },
                breakfast: { type: Type.STRING },
                lunch: { type: Type.STRING },
                snacks: { type: Type.STRING },
                dinner: { type: Type.STRING },
                mealsHighlight: { type: Type.STRING },
                workout: { type: Type.STRING },
                targetSteps: { type: Type.NUMBER },
              },
            },
          },
          monthlyPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                weekLabel: { type: Type.STRING },
                milestone: { type: Type.STRING },
                nutritionFocus: { type: Type.STRING },
                expectedChange: { type: Type.STRING },
              },
            },
          },
          yearlyPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                quarter: { type: Type.STRING },
                phaseName: { type: Type.STRING },
                goalFocus: { type: Type.STRING },
                healthCheckpoint: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export async function askNutritionAssistantWithGemini(params: {
  question: string;
  mealContext?: string;
  profile?: Record<string, unknown>;
  language: string;
}) {
  const ai = getAiClient();
  const langName = resolveLanguageName(params.language);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `User question: "${params.question}"
Meal or food context: ${params.mealContext || 'General daily nutrition'}
User profile: diet_type=${String(params.profile?.diet_type || 'vegetarian')}, dietary_preference=${String(params.profile?.dietary_preference || 'balanced')}, goal=${String(params.profile?.goal || 'maintenance')}, allergies=${String(params.profile?.food_allergies || 'none')}, diabetic=${Boolean(params.profile?.is_diabetic)}, post_pregnancy=${Boolean(params.profile?.is_post_pregnancy)}.
Answer clearly in ${langName}.`,
    config: {
      systemInstruction: `You are Smart AI NutriVision's friendly AI Nutrition Assistant. Answer user questions about food nutrients, meal pairings ("What can I eat with this meal?"), healthier alternatives, and allergy safety. Respect the user's diet_type and flag any relevant food_allergies. Return strict JSON in ${langName}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          keyNutrients: { type: Type.ARRAY, items: { type: Type.STRING } },
          pairingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          healthierAlternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
          allergyCheck: { type: Type.STRING },
        },
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export async function generateMoodCravingGuidance(params: {
  mood: string;
  cravingPreference: string;
  cyclePhase: string;
  language: string;
}) {
  const ai = getAiClient();
  const langName = resolveLanguageName(params.language);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Mood: ${params.mood}. Craving preference: ${params.cravingPreference || 'both spicy and sweet'}. Cycle phase: ${params.cyclePhase}. Provide supportive hormone-nutrition insight plus 1 healthy spicy recipe and 1 healthy sweet recipe in ${langName}.`,
    config: {
      systemInstruction: `You are an empathetic women's health & nutritional psychiatrist assistant. Respond strictly in JSON in ${langName}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          hormonalInsight: { type: Type.STRING },
          spicyRecommendation: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              whyItHelps: { type: Type.STRING },
              calories: { type: Type.NUMBER },
              ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          sweetRecommendation: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              whyItHelps: { type: Type.STRING },
              calories: { type: Type.NUMBER },
              ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export async function generateCustomRecipeWithGemini(params: {
  query: string;
  goal?: string;
  dietType?: string;
  dietaryPreference?: string;
  foodAllergies?: string;
  language: string;
}) {
  const ai = getAiClient();
  const langName = resolveLanguageName(params.language);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Create a detailed healthy recipe for: "${params.query}".
User profile context: Goal=${params.goal || 'weight_loss'}, DietType=${params.dietType || 'vegetarian'}, DietaryPreference=${params.dietaryPreference || 'balanced'}, Allergies to avoid=${params.foodAllergies || 'none'}.
Write all text in ${langName}.`,
    config: {
      systemInstruction: `You are Smart AI NutriVision Chef & Clinical Nutritionist. Create practical international or Indian recipes tailored to gym workouts, weight loss, weight gain, diabetic care, postpartum recovery, or skin glow. Respect dietType and avoid foodAllergies. Return strict JSON in ${langName}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          cuisine: { type: Type.STRING },
          prepTime: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          fiberG: { type: Type.NUMBER },
          sugarG: { type: Type.NUMBER },
          sodiumMg: { type: Type.NUMBER },
          giLevel: { type: Type.STRING },
          micronutrients: { type: Type.STRING },
          benefitTag: { type: Type.STRING },
          ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          allergyNote: { type: Type.STRING },
        },
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}
