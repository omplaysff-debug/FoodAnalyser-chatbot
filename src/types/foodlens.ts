export type IngredientCategory =
  | 'Basic food ingredients'
  | 'Preservatives'
  | 'Artificial colours'
  | 'Sweeteners'
  | 'Flavour enhancers'
  | 'Emulsifiers'
  | 'Acidity regulators'
  | 'Stabilizers'
  | 'Other additives';

export interface IngredientDetail {
  name: string;
  insCode?: string | null;
  category: IngredientCategory;
  simpleExplanation: string;
  purposeInFood: string;
  evidenceBasedInfo: string;
  uncertaintyOrLimitations?: string | null;
}

export interface NutritionData {
  servingSize: string | null;
  servingSizeNumeric: number | null;
  servingUnit: 'g' | 'ml' | 'unit' | null;
  energyKj: number | null;
  caloriesKcal: number | null;
  proteinG: number | null;
  totalCarbsG: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  totalFatG: number | null;
  saturatedFatG: number | null;
  transFatG: number | null;
  dietaryFibreG: number | null;
  sodiumMg: number | null;
  basisLabel?: string | null;
}

export interface AllergenData {
  explicitAllergens: string[];
  crossContaminationWarnings: string[];
  allergenNotes: string;
}

export interface ProsConsItem {
  title: string;
  detail: string;
}

export interface FoodInsights {
  priorConclusion?: string;
  pros?: ProsConsItem[];
  cons?: ProsConsItem[];
  benefits?: string[];
  riskFactors?: string[];
  mainObservations: string[];
  ingredientsWorthUnderstanding: string[];
  highSugarObservation: string | null;
  highSodiumObservation: string | null;
  proteinAndFibreObservation: string | null;
  potentialAllergensSummary: string | null;
  missingLabelInformation: string[];
  labelConfidence: 'high' | 'medium' | 'low';
  confidenceNote: string;
}

export interface FoodAnalysisRecord {
  id: number;
  product_name: string;
  brand_name: string | null;
  serving_size: string | null;
  serving_size_grams: number | null;
  serving_unit: string | null;
  image_path: string;
  extracted_text: string;
  ingredients: string[];
  nutrition_data: NutritionData;
  ingredient_analysis: IngredientDetail[];
  allergen_data: AllergenData;
  insights_data: FoodInsights;
  created_at: string;
}

export interface ComparisonMetricsRow {
  nutrient: string;
  unit: string;
  productAPerServing: number | null;
  productBPerServing: number | null;
  productAPer100: number | null;
  productBPer100: number | null;
  differenceNote: string;
}

export interface BetterMatchCriterion {
  criterionTitle: string;
  targetValue: string;
  whyItMatters: string;
  howToCheckLabel: string;
}

export interface ProductComparisonResult {
  normalizationUsed: boolean;
  normalizationBasis: string;
  normalizationWarning: string | null;
  summaryExplanation: string;
  preferenceMatchReasoning: string;
  ingredientDifferences: {
    onlyInA: string[];
    onlyInB: string[];
    sharedKeyIngredients: string[];
    additiveSummaryA: string;
    additiveSummaryB: string;
  };
  allergenComparison: {
    onlyInA: string[];
    onlyInB: string[];
    inBoth: string[];
    preferenceConflictWarning: string | null;
  };
  nutritionComparisonRows: ComparisonMetricsRow[];
  betterMatchCriteria: BetterMatchCriterion[];
}

export interface ProductComparisonRecord {
  id: number;
  product_a_id: number;
  product_b_id: number;
  preferences: string[];
  comparison_result: ProductComparisonResult;
  created_at: string;
  productA?: FoodAnalysisRecord;
  productB?: FoodAnalysisRecord;
}

export interface ChatMessageRecord {
  id: number;
  analysis_id: number | null;
  user_message: string;
  ai_response: string;
  created_at: string;
}

export interface DashboardSummary {
  totalProductsAnalyzed: number;
  totalProductsCompared: number;
  totalAllergenAlerts: number;
  totalChatQueries: number;
  recentAnalyses: FoodAnalysisRecord[];
  nutritionOverview: {
    proteinAvgG: number;
    carbsAvgG: number;
    fatsAvgG: number;
    sugarAvgG: number;
    sodiumAvgMg: number;
    sampleCount: number;
  };
  smartTip: string;
  activitySeries: {
    label: string;
    analyses: number;
  }[];
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

