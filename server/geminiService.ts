import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AllergenData,
  ChatMessageRecord,
  FoodAnalysisRecord,
  FoodInsights,
  IngredientDetail,
  NutritionData,
  ProductComparisonResult,
} from '../src/types/foodlens.ts';
import { prepareImageForGemini } from './imageProcessing.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

export class GeminiServiceError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      503
    );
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

async function withRetryAndTimeout<T>(fn: () => Promise<T>, timeoutMs = 90000, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await Promise.race([
        fn(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new GeminiServiceError('AI analysis timed out. Please try again.', 504)), timeoutMs)
        ),
      ]);
      return result;
    } catch (err: unknown) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isRateOrTransient =
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.includes('503') ||
        message.includes('500') ||
        message.includes('UNAVAILABLE') ||
        message.includes('ECONNRESET') ||
        message.includes('ETIMEDOUT') ||
        message.includes('fetch failed');

      if (attempt < maxRetries && isRateOrTransient) {
        await new Promise((r) => setTimeout(r, 900 * Math.pow(2, attempt)));
        continue;
      }
      break;
    }
  }

  if (lastError instanceof GeminiServiceError) {
    throw lastError;
  }
  const msg = lastError instanceof Error ? lastError.message : 'Unexpected Gemini API failure.';
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    throw new GeminiServiceError(
      'Gemini API key is invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403
    );
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    throw new GeminiServiceError(
      'Gemini API rate limit reached. Please wait a moment and try again.',
      429
    );
  }
  throw new GeminiServiceError(`AI service error: ${msg}`, 502);
}

export interface AnalyzedLabelOutput {
  productName: string;
  brandName: string | null;
  extractedTextSummary: string;
  ingredients: string[];
  nutritionData: NutritionData;
  ingredientAnalysis: IngredientDetail[];
  allergenData: AllergenData;
  insightsData: FoodInsights;
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    productName: {
      type: Type.STRING,
      description: 'Product name visible on the label, or "Unidentified Food Product" if unreadable.',
    },
    brandName: {
      type: Type.STRING,
      nullable: true,
      description: 'Brand name if clearly visible on the label, otherwise null.',
    },
    extractedTextSummary: {
      type: Type.STRING,
      description: 'Clean normalized transcription of the ingredient and nutrition text read from the label.',
    },
    ingredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ordered list of extracted ingredients exactly as printed.',
    },
    nutritionData: {
      type: Type.OBJECT,
      properties: {
        servingSize: { type: Type.STRING, nullable: true },
        servingSizeNumeric: { type: Type.NUMBER, nullable: true },
        servingUnit: { type: Type.STRING, nullable: true },
        energyKj: { type: Type.NUMBER, nullable: true },
        caloriesKcal: { type: Type.NUMBER, nullable: true },
        proteinG: { type: Type.NUMBER, nullable: true },
        totalCarbsG: { type: Type.NUMBER, nullable: true },
        totalSugarG: { type: Type.NUMBER, nullable: true },
        addedSugarG: { type: Type.NUMBER, nullable: true },
        totalFatG: { type: Type.NUMBER, nullable: true },
        saturatedFatG: { type: Type.NUMBER, nullable: true },
        transFatG: { type: Type.NUMBER, nullable: true },
        dietaryFibreG: { type: Type.NUMBER, nullable: true },
        sodiumMg: { type: Type.NUMBER, nullable: true },
        basisLabel: { type: Type.STRING, nullable: true },
      },
      required: [
        'servingSize',
        'servingSizeNumeric',
        'servingUnit',
        'caloriesKcal',
        'proteinG',
        'totalCarbsG',
        'totalSugarG',
        'totalFatG',
        'saturatedFatG',
        'transFatG',
        'dietaryFibreG',
        'sodiumMg',
      ],
    },
    ingredientAnalysis: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          insCode: { type: Type.STRING, nullable: true },
          category: {
            type: Type.STRING,
            description:
              'Must be one of: Basic food ingredients, Preservatives, Artificial colours, Sweeteners, Flavour enhancers, Emulsifiers, Acidity regulators, Stabilizers, Other additives',
          },
          simpleExplanation: { type: Type.STRING },
          purposeInFood: { type: Type.STRING },
          evidenceBasedInfo: { type: Type.STRING },
          uncertaintyOrLimitations: { type: Type.STRING, nullable: true },
        },
        required: [
          'name',
          'category',
          'simpleExplanation',
          'purposeInFood',
          'evidenceBasedInfo',
        ],
      },
    },
    allergenData: {
      type: Type.OBJECT,
      properties: {
        explicitAllergens: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Allergens explicitly present in ingredients or CONTAINS statements.',
        },
        crossContaminationWarnings: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Allergens mentioned in May contain / shared facility / trace warnings.',
        },
        allergenNotes: { type: Type.STRING },
      },
      required: ['explicitAllergens', 'crossContaminationWarnings', 'allergenNotes'],
    },
    insightsData: {
      type: Type.OBJECT,
      properties: {
        priorConclusion: {
          type: Type.STRING,
          description:
            'A balanced 2-3 sentence prior conclusion summarizing the overall nutritional profile, key strengths, and main caveats of this food item.',
        },
        pros: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              detail: { type: Type.STRING },
            },
            required: ['title', 'detail'],
          },
          description: '2-4 key nutritional or ingredient pros observed directly from the label.',
        },
        cons: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              detail: { type: Type.STRING },
            },
            required: ['title', 'detail'],
          },
          description: '2-4 key nutritional or ingredient cons observed directly from the label.',
        },
        benefits: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Detailed, evidence-based potential benefits of the nutrients or wholesome ingredients present in this product.',
        },
        riskFactors: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Detailed, objective risk factors or dietary cautions based on the label (e.g., high sodium, added sugars, saturated fats, allergens, or ultra-processed ingredients).',
        },
        mainObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
        ingredientsWorthUnderstanding: { type: Type.ARRAY, items: { type: Type.STRING } },
        highSugarObservation: { type: Type.STRING, nullable: true },
        highSodiumObservation: { type: Type.STRING, nullable: true },
        proteinAndFibreObservation: { type: Type.STRING, nullable: true },
        potentialAllergensSummary: { type: Type.STRING, nullable: true },
        missingLabelInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
        labelConfidence: { type: Type.STRING },
        confidenceNote: { type: Type.STRING },
      },
      required: [
        'priorConclusion',
        'pros',
        'cons',
        'benefits',
        'riskFactors',
        'mainObservations',
        'ingredientsWorthUnderstanding',
        'missingLabelInformation',
        'labelConfidence',
        'confidenceNote',
      ],
    },
  },
  required: [
    'productName',
    'extractedTextSummary',
    'ingredients',
    'nutritionData',
    'ingredientAnalysis',
    'allergenData',
    'insightsData',
  ],
};

export async function analyzeFoodLabelWithGemini(params: {
  imageBuffer: Buffer;
  mimeType: string;
  ocrText: string;
  correctedText?: string;
  productNameOverride?: string;
}): Promise<AnalyzedLabelOutput> {
  const ai = getAiClient();
  const optimized = await prepareImageForGemini(params.imageBuffer).catch(() => ({
    buffer: params.imageBuffer,
    mimeType: params.mimeType,
  }));
  const base64Image = optimized.buffer.toString('base64');
  const userText = params.correctedText?.trim() || params.ocrText.trim();

  const prompt = `Analyze the attached food label or food item image and OCR text.

RULES (CRITICAL):
1. EXTRACTED FACTS VS EXPLANATIONS: Extract product name, brand, serving size, ingredients, and nutrition facts from what is visibly printed on the label image or provided in the user-verified OCR text. If the image shows a whole/prepared food item or front-of-pack without a nutrition panel, identify the visible food item clearly and note the missing nutrition panel in "missingLabelInformation".
2. NEVER INVENT MISSING VALUES: If a nutrient (e.g., trans fat, dietary fibre, added sugar, sodium) is NOT printed or unreadable, set it to null and list it in "missingLabelInformation". Do NOT guess or extrapolate missing numbers!
3. SERVING BASIS: Extract nutrition numbers matching the serving size printed (or per 100g/100ml if that is the only column printed, and set basisLabel accordingly, e.g., "Per serving (70 g)" or "Per 100 g"). Set servingSizeNumeric and servingUnit ("g", "ml", or "unit") accurately so later comparisons can normalize to 100g/100ml.
4. INGREDIENT CATEGORIES: Classify EVERY ingredient into one of these exact categories (keep each explanation concise, 1–2 clear sentences):
   - Basic food ingredients
   - Preservatives
   - Artificial colours
   - Sweeteners
   - Flavour enhancers
   - Emulsifiers
   - Acidity regulators
   - Stabilizers
   - Other additives
5. INDIAN INS CODES: Recognize INS numbers (such as INS 621, INS 330, INS 322, INS 412, INS 471, INS 500, INS 501, INS 150d, INS 211, INS 319, INS 635, INS 955, etc.) and put the INS code in "insCode".
6. OBJECTIVE TONE: Never declare an ingredient "toxic" or a product "dangerous". Provide calm, evidence-based food science explanations, and state uncertainties or label limitations where applicable.
7. ALLERGENS: Carefully separate explicitly listed allergens (Peanuts, Milk, Soy, Wheat, Gluten-containing cereals, Tree nuts, Eggs, Sesame, Fish, Shellfish, Mustard) into "explicitAllergens", and "May contain / traces / shared facility" notices into "crossContaminationWarnings".
8. LABEL CONFIDENCE: Set "labelConfidence" to "high", "medium", or "low" depending on image legibility.
9. PRIOR CONCLUSION, PROS & CONS, BENEFITS & RISK FACTORS:
   - Provide a clear "priorConclusion" summarizing the food item's overall profile right up front.
   - List 2–4 concrete "pros" (title + detail) and 2–4 concrete "cons" (title + detail) grounded strictly in the visible nutrition facts and ingredients.
   - List detailed "benefits" (nutritional value, energy, protein, fibre, micronutrients, or clean ingredients) and detailed "riskFactors" (such as elevated sodium, added sugar, saturated fat, allergen triggers, or frequent consumption of ultra-processed additives) using balanced, non-sensational language.

${params.productNameOverride ? `User-supplied product name hint: ${params.productNameOverride}` : ''}
OCR-extracted / user-corrected text:
"""
${userText || '(No OCR text extracted — rely carefully on visible text or food details in the image and note any unreadable sections.)'}
"""`;

  const response = await withRetryAndTimeout(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: optimized.mimeType,
              data: base64Image,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        systemInstruction:
          'You are FoodLens AI, an accurate, evidence-based food label reading and nutrition science engine. Return strictly valid JSON matching the schema. Never fabricate missing label values.',
        responseMimeType: 'application/json',
        responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  let rawJson = (response.text ?? '{}').trim();
  if (rawJson.startsWith('```')) {
    rawJson = rawJson.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }
  let parsed: Partial<AnalyzedLabelOutput>;
  try {
    parsed = JSON.parse(rawJson) as Partial<AnalyzedLabelOutput>;
  } catch {
    throw new GeminiServiceError('AI returned an invalid structured response. Please retry the scan.', 502);
  }

  const productName =
    params.productNameOverride?.trim() ||
    (typeof parsed.productName === 'string' && parsed.productName.trim()) ||
    'Unidentified Food Product';

  const n = parsed.nutritionData ?? ({} as Partial<NutritionData>);
  const numOrNull = (val: unknown): number | null =>
    typeof val === 'number' && Number.isFinite(val) ? val : null;

  const nutritionData: NutritionData = {
    servingSize: typeof n.servingSize === 'string' ? n.servingSize : null,
    servingSizeNumeric: numOrNull(n.servingSizeNumeric),
    servingUnit:
      n.servingUnit === 'g' || n.servingUnit === 'ml' || n.servingUnit === 'unit'
        ? n.servingUnit
        : null,
    energyKj: numOrNull(n.energyKj),
    caloriesKcal: numOrNull(n.caloriesKcal),
    proteinG: numOrNull(n.proteinG),
    totalCarbsG: numOrNull(n.totalCarbsG),
    totalSugarG: numOrNull(n.totalSugarG),
    addedSugarG: numOrNull(n.addedSugarG),
    totalFatG: numOrNull(n.totalFatG),
    saturatedFatG: numOrNull(n.saturatedFatG),
    transFatG: numOrNull(n.transFatG),
    dietaryFibreG: numOrNull(n.dietaryFibreG),
    sodiumMg: numOrNull(n.sodiumMg),
    basisLabel: typeof n.basisLabel === 'string' ? n.basisLabel : null,
  };

  const allergenData: AllergenData = {
    explicitAllergens: Array.isArray(parsed.allergenData?.explicitAllergens)
      ? parsed.allergenData.explicitAllergens.map(String)
      : [],
    crossContaminationWarnings: Array.isArray(parsed.allergenData?.crossContaminationWarnings)
      ? parsed.allergenData.crossContaminationWarnings.map(String)
      : [],
    allergenNotes:
      typeof parsed.allergenData?.allergenNotes === 'string'
        ? parsed.allergenData.allergenNotes
        : 'No explicit allergen notes printed.',
  };

  const rawInsights = parsed.insightsData ?? ({} as Partial<FoodInsights>);
  const confidenceRaw = String(rawInsights.labelConfidence || 'medium').toLowerCase();
  const labelConfidence: 'high' | 'medium' | 'low' =
    confidenceRaw === 'high' || confidenceRaw === 'low' ? confidenceRaw : 'medium';

  const insightsData: FoodInsights = {
    priorConclusion:
      typeof rawInsights.priorConclusion === 'string' ? rawInsights.priorConclusion : '',
    pros: Array.isArray(rawInsights.pros) ? rawInsights.pros : [],
    cons: Array.isArray(rawInsights.cons) ? rawInsights.cons : [],
    benefits: Array.isArray(rawInsights.benefits) ? rawInsights.benefits.map(String) : [],
    riskFactors: Array.isArray(rawInsights.riskFactors) ? rawInsights.riskFactors.map(String) : [],
    mainObservations: Array.isArray(rawInsights.mainObservations)
      ? rawInsights.mainObservations.map(String)
      : [],
    ingredientsWorthUnderstanding: Array.isArray(rawInsights.ingredientsWorthUnderstanding)
      ? rawInsights.ingredientsWorthUnderstanding.map(String)
      : [],
    highSugarObservation:
      typeof rawInsights.highSugarObservation === 'string' ? rawInsights.highSugarObservation : null,
    highSodiumObservation:
      typeof rawInsights.highSodiumObservation === 'string'
        ? rawInsights.highSodiumObservation
        : null,
    proteinAndFibreObservation:
      typeof rawInsights.proteinAndFibreObservation === 'string'
        ? rawInsights.proteinAndFibreObservation
        : null,
    potentialAllergensSummary:
      typeof rawInsights.potentialAllergensSummary === 'string'
        ? rawInsights.potentialAllergensSummary
        : null,
    missingLabelInformation: Array.isArray(rawInsights.missingLabelInformation)
      ? rawInsights.missingLabelInformation.map(String)
      : [],
    labelConfidence,
    confidenceNote:
      typeof rawInsights.confidenceNote === 'string'
        ? rawInsights.confidenceNote
        : 'Analysis generated from visible image details.',
  };

  return {
    productName,
    brandName: typeof parsed.brandName === 'string' && parsed.brandName.trim() ? parsed.brandName : null,
    extractedTextSummary:
      typeof parsed.extractedTextSummary === 'string' ? parsed.extractedTextSummary : '',
    ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients.map(String) : [],
    nutritionData,
    ingredientAnalysis: Array.isArray(parsed.ingredientAnalysis) ? parsed.ingredientAnalysis : [],
    allergenData,
    insightsData,
  };
}

const COMPARISON_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    normalizationUsed: { type: Type.BOOLEAN },
    normalizationBasis: { type: Type.STRING },
    normalizationWarning: { type: Type.STRING, nullable: true },
    summaryExplanation: { type: Type.STRING },
    preferenceMatchReasoning: { type: Type.STRING },
    ingredientDifferences: {
      type: Type.OBJECT,
      properties: {
        onlyInA: { type: Type.ARRAY, items: { type: Type.STRING } },
        onlyInB: { type: Type.ARRAY, items: { type: Type.STRING } },
        sharedKeyIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
        additiveSummaryA: { type: Type.STRING },
        additiveSummaryB: { type: Type.STRING },
      },
      required: [
        'onlyInA',
        'onlyInB',
        'sharedKeyIngredients',
        'additiveSummaryA',
        'additiveSummaryB',
      ],
    },
    allergenComparison: {
      type: Type.OBJECT,
      properties: {
        onlyInA: { type: Type.ARRAY, items: { type: Type.STRING } },
        onlyInB: { type: Type.ARRAY, items: { type: Type.STRING } },
        inBoth: { type: Type.ARRAY, items: { type: Type.STRING } },
        preferenceConflictWarning: { type: Type.STRING, nullable: true },
      },
      required: ['onlyInA', 'onlyInB', 'inBoth'],
    },
    nutritionComparisonRows: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nutrient: { type: Type.STRING },
          unit: { type: Type.STRING },
          productAPerServing: { type: Type.NUMBER, nullable: true },
          productBPerServing: { type: Type.NUMBER, nullable: true },
          productAPer100: { type: Type.NUMBER, nullable: true },
          productBPer100: { type: Type.NUMBER, nullable: true },
          differenceNote: { type: Type.STRING },
        },
        required: [
          'nutrient',
          'unit',
          'productAPerServing',
          'productBPerServing',
          'productAPer100',
          'productBPer100',
          'differenceNote',
        ],
      },
    },
    betterMatchCriteria: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterionTitle: { type: Type.STRING },
          targetValue: { type: Type.STRING },
          whyItMatters: { type: Type.STRING },
          howToCheckLabel: { type: Type.STRING },
        },
        required: ['criterionTitle', 'targetValue', 'whyItMatters', 'howToCheckLabel'],
      },
    },
  },
  required: [
    'normalizationUsed',
    'normalizationBasis',
    'summaryExplanation',
    'preferenceMatchReasoning',
    'ingredientDifferences',
    'allergenComparison',
    'nutritionComparisonRows',
    'betterMatchCriteria',
  ],
};

function normalizeNutritionPer100(n: NutritionData): Record<string, number | null> | null {
  const size = n.servingSizeNumeric;
  if (!size || size <= 0 || (n.servingUnit !== 'g' && n.servingUnit !== 'ml')) {
    return null;
  }
  const factor = 100 / size;
  const scale = (v: number | null) => (typeof v === 'number' ? Number((v * factor).toFixed(2)) : null);
  return {
    caloriesKcal: scale(n.caloriesKcal),
    proteinG: scale(n.proteinG),
    totalCarbsG: scale(n.totalCarbsG),
    totalSugarG: scale(n.totalSugarG),
    totalFatG: scale(n.totalFatG),
    saturatedFatG: scale(n.saturatedFatG),
    transFatG: scale(n.transFatG),
    dietaryFibreG: scale(n.dietaryFibreG),
    sodiumMg: scale(n.sodiumMg),
  };
}

export async function compareProductsWithGemini(params: {
  productA: FoodAnalysisRecord;
  productB: FoodAnalysisRecord;
  preferences: string[];
  avoidAllergens: string[];
}): Promise<ProductComparisonResult> {
  const ai = getAiClient();

  const normA = normalizeNutritionPer100(params.productA.nutrition_data);
  const normB = normalizeNutritionPer100(params.productB.nutrition_data);

  const prompt = `Compare these two analyzed packaged food products side-by-side.

PRODUCT A:
- Name: ${params.productA.product_name}
- Brand: ${params.productA.brand_name ?? 'Unknown'}
- Serving Size: ${params.productA.nutrition_data.servingSize ?? 'Not specified'}
- Ingredients: ${params.productA.ingredients.join(', ')}
- Explicit Allergens: ${params.productA.allergen_data.explicitAllergens.join(', ') || 'None detected'}
- Cross-Contamination Warnings: ${params.productA.allergen_data.crossContaminationWarnings.join(', ') || 'None'}
- Raw Nutrition: ${JSON.stringify(params.productA.nutrition_data)}
- Pre-computed Per-100g/ml Values (null if serving weight/volume missing): ${JSON.stringify(normA)}

PRODUCT B:
- Name: ${params.productB.product_name}
- Brand: ${params.productB.brand_name ?? 'Unknown'}
- Serving Size: ${params.productB.nutrition_data.servingSize ?? 'Not specified'}
- Ingredients: ${params.productB.ingredients.join(', ')}
- Explicit Allergens: ${params.productB.allergen_data.explicitAllergens.join(', ') || 'None detected'}
- Cross-Contamination Warnings: ${params.productB.allergen_data.crossContaminationWarnings.join(', ') || 'None'}
- Raw Nutrition: ${JSON.stringify(params.productB.nutrition_data)}
- Pre-computed Per-100g/ml Values (null if serving weight/volume missing): ${JSON.stringify(normB)}

USER PREFERENCES:
- Selected nutrition/diet goals: ${params.preferences.length ? params.preferences.join(', ') : 'General balanced comparison'}
- Allergens to avoid: ${params.avoidAllergens.length ? params.avoidAllergens.join(', ') : 'None specified'}

STRICT RULES:
1. NEVER compare values across different serving sizes without normalization. Use the pre-computed per-100g/ml numbers when both products have numeric g/ml serving sizes. If one or both lack numeric g/ml serving sizes, set normalizationUsed=false, leave productAPer100/productBPer100 null where uncomputable, and explain the limitation in normalizationWarning.
2. NEVER claim one product is universally healthier. Always frame conclusions relative to the user's selected preferences (e.g., "Product A contains more sugar per 100 g, while Product B provides more protein. Based on your selected preferences, Product B may be a better match.").
3. For "betterMatchCriteria" ("Find a Better Match"), provide 3–4 concrete label-reading selection criteria tailored to the user's preferences. NEVER invent fake brand names or fabricated product nutrition values.
4. Include comparison rows for: Energy/Calories (kcal), Protein (g), Total Carbohydrates (g), Total Sugar (g), Total Fat (g), Saturated Fat (g), Trans Fat (g), Dietary Fibre (g), and Sodium (mg).`;

  const response = await withRetryAndTimeout(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are FoodLens AI Product Comparator. Provide objective, normalized nutritional comparisons and preference-based reasoning in strict JSON.',
        responseMimeType: 'application/json',
        responseSchema: COMPARISON_RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  let rawJson = (response.text ?? '{}').trim();
  if (rawJson.startsWith('```')) {
    rawJson = rawJson.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }
  try {
    return JSON.parse(rawJson) as ProductComparisonResult;
  } catch {
    throw new GeminiServiceError('AI failed to generate a valid comparison structure.', 502);
  }
}

export async function chatWithFoodLensAssistant(params: {
  message: string;
  selectedAnalysis?: FoodAnalysisRecord | null;
  secondaryAnalysis?: FoodAnalysisRecord | null;
  history: ChatMessageRecord[];
}): Promise<string> {
  const ai = getAiClient();

  const contextParts: string[] = [];
  if (params.selectedAnalysis) {
    const a = params.selectedAnalysis;
    contextParts.push(`ACTIVE PRODUCT CONTEXT:
- Product: ${a.product_name} (${a.brand_name ?? 'Brand unlisted'})
- Serving Size: ${a.nutrition_data.servingSize ?? 'Not listed'}
- Ingredients: ${a.ingredients.join(', ')}
- Additive / INS Details: ${a.ingredient_analysis
      .map((i) => `${i.name}${i.insCode ? ` (${i.insCode})` : ''} [${i.category}]: ${i.simpleExplanation}`)
      .join(' | ')}
- Explicit Allergens: ${a.allergen_data.explicitAllergens.join(', ') || 'None'}
- Cross-Contamination Warnings: ${a.allergen_data.crossContaminationWarnings.join(', ') || 'None'}
- Nutrition Facts: ${JSON.stringify(a.nutrition_data)}`);
  }

  if (params.secondaryAnalysis) {
    const b = params.secondaryAnalysis;
    contextParts.push(`SECOND PRODUCT CONTEXT (for comparison questions):
- Product: ${b.product_name} (${b.brand_name ?? 'Brand unlisted'})
- Serving Size: ${b.nutrition_data.servingSize ?? 'Not listed'}
- Ingredients: ${b.ingredients.join(', ')}
- Nutrition Facts: ${JSON.stringify(b.nutrition_data)}
- Explicit Allergens: ${b.allergen_data.explicitAllergens.join(', ') || 'None'}`);
  }

  const recentHistory = params.history
    .slice(-8)
    .map((m) => `User: ${m.user_message}\nAssistant: ${m.ai_response}`)
    .join('\n\n');

  const prompt = `${contextParts.length ? contextParts.join('\n\n') : 'No specific food label is currently selected. Answer general food ingredient, INS additive, or nutrition science questions clearly.'}

${recentHistory ? `RECENT CONVERSATION:\n${recentHistory}\n\n` : ''}USER QUESTION:
${params.message}`;

  const response = await withRetryAndTimeout(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are FoodLens AI Assistant, a friendly, clear, evidence-based food label and nutrition educator. Explain ingredients, Indian INS additive numbers, nutrition facts, and allergens in simple everyday English. Reference the active product facts when provided. Never diagnose medical conditions, prescribe diets, or give medical treatment advice—recommend consulting a qualified healthcare professional or registered dietitian for personal medical questions. Avoid calling ingredients "toxic" or foods "dangerous". Keep answers concise, structured, and easy to scan.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  return (response.text ?? 'I could not generate an answer for that question. Please try rephrasing.').trim();
}
