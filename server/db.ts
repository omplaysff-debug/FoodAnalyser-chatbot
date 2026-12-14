import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AllergenData,
  ChatMessageRecord,
  DashboardSummary,
  FoodAnalysisRecord,
  FoodInsights,
  IngredientDetail,
  NutritionData,
  ProductComparisonRecord,
  ProductComparisonResult,
} from '../src/types/foodlens.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'foodlens.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS FoodAnalysis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT NOT NULL,
    brand_name TEXT,
    serving_size TEXT,
    serving_size_grams REAL,
    serving_unit TEXT,
    image_path TEXT NOT NULL,
    extracted_text TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    nutrition_data TEXT NOT NULL,
    ingredient_analysis TEXT NOT NULL,
    allergen_data TEXT NOT NULL,
    insights_data TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ProductComparison (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_a_id INTEGER NOT NULL,
    product_b_id INTEGER NOT NULL,
    preferences TEXT NOT NULL,
    comparison_result TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (product_a_id) REFERENCES FoodAnalysis(id) ON DELETE CASCADE,
    FOREIGN KEY (product_b_id) REFERENCES FoodAnalysis(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ChatHistory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_id INTEGER,
    user_message TEXT NOT NULL,
    ai_response TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (analysis_id) REFERENCES FoodAnalysis(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS Users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Safely add username column if Users table existed from an earlier run
const userCols = db.prepare('PRAGMA table_info(Users)').all() as unknown as Array<{ name: string }>;
if (!userCols.some((c) => c.name === 'username')) {
  db.exec('ALTER TABLE Users ADD COLUMN username TEXT;');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON Users(username);');
}

export interface UserRow {
  id: number;
  username: string;
  full_name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export function getUserByEmail(email: string): UserRow | null {
  const normalized = email.trim().toLowerCase();
  const row = db
    .prepare(
      'SELECT id, COALESCE(username, email) AS username, full_name, email, password_hash, created_at FROM Users WHERE email = ?'
    )
    .get(normalized) as unknown as UserRow | undefined;
  return row ?? null;
}

export function getUserByUsername(username: string): UserRow | null {
  const normalized = username.trim().toLowerCase();
  const row = db
    .prepare(
      'SELECT id, COALESCE(username, email) AS username, full_name, email, password_hash, created_at FROM Users WHERE lower(username) = ?'
    )
    .get(normalized) as unknown as UserRow | undefined;
  return row ?? null;
}

export function getUserById(id: number): Omit<UserRow, 'password_hash'> | null {
  const row = db
    .prepare(
      'SELECT id, COALESCE(username, email) AS username, full_name, email, created_at FROM Users WHERE id = ?'
    )
    .get(id) as unknown as Omit<UserRow, 'password_hash'> | undefined;
  return row ?? null;
}

export function createUser(input: {
  username: string;
  full_name: string;
  email: string;
  password_hash: string;
}): Omit<UserRow, 'password_hash'> {
  const createdAt = new Date().toISOString();
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim().toLowerCase();
  const result = db
    .prepare(`
      INSERT INTO Users (username, full_name, email, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(normalizedUsername, input.full_name.trim(), normalizedEmail, input.password_hash, createdAt);

  const id = Number(result.lastInsertRowid);
  const created = getUserById(id);
  if (!created) {
    throw new Error('Failed to retrieve created user account.');
  }
  return created;
}

interface RawFoodAnalysisRow {
  id: number;
  product_name: string;
  brand_name: string | null;
  serving_size: string | null;
  serving_size_grams: number | null;
  serving_unit: string | null;
  image_path: string;
  extracted_text: string;
  ingredients: string;
  nutrition_data: string;
  ingredient_analysis: string;
  allergen_data: string;
  insights_data: string;
  created_at: string;
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function hydrateAnalysis(row: RawFoodAnalysisRow): FoodAnalysisRecord {
  return {
    id: row.id,
    product_name: row.product_name,
    brand_name: row.brand_name,
    serving_size: row.serving_size,
    serving_size_grams: row.serving_size_grams,
    serving_unit: row.serving_unit,
    image_path: row.image_path,
    extracted_text: row.extracted_text,
    ingredients: parseJsonSafe<string[]>(row.ingredients, []),
    nutrition_data: parseJsonSafe<NutritionData>(row.nutrition_data, {
      servingSize: null,
      servingSizeNumeric: null,
      servingUnit: null,
      energyKj: null,
      caloriesKcal: null,
      proteinG: null,
      totalCarbsG: null,
      totalSugarG: null,
      addedSugarG: null,
      totalFatG: null,
      saturatedFatG: null,
      transFatG: null,
      dietaryFibreG: null,
      sodiumMg: null,
    }),
    ingredient_analysis: parseJsonSafe<IngredientDetail[]>(row.ingredient_analysis, []),
    allergen_data: parseJsonSafe<AllergenData>(row.allergen_data, {
      explicitAllergens: [],
      crossContaminationWarnings: [],
      allergenNotes: '',
    }),
    insights_data: parseJsonSafe<FoodInsights>(row.insights_data, {
      mainObservations: [],
      ingredientsWorthUnderstanding: [],
      highSugarObservation: null,
      highSodiumObservation: null,
      proteinAndFibreObservation: null,
      potentialAllergensSummary: null,
      missingLabelInformation: [],
      labelConfidence: 'medium',
      confidenceNote: '',
    }),
    created_at: row.created_at,
  };
}

export function insertFoodAnalysis(input: Omit<FoodAnalysisRecord, 'id' | 'created_at'>): FoodAnalysisRecord {
  const createdAt = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO FoodAnalysis (
      product_name, brand_name, serving_size, serving_size_grams, serving_unit,
      image_path, extracted_text, ingredients, nutrition_data,
      ingredient_analysis, allergen_data, insights_data, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    input.product_name,
    input.brand_name,
    input.serving_size,
    input.serving_size_grams,
    input.serving_unit,
    input.image_path,
    input.extracted_text,
    JSON.stringify(input.ingredients),
    JSON.stringify(input.nutrition_data),
    JSON.stringify(input.ingredient_analysis),
    JSON.stringify(input.allergen_data),
    JSON.stringify(input.insights_data),
    createdAt
  );

  const id = Number(result.lastInsertRowid);
  const saved = getFoodAnalysisById(id);
  if (!saved) {
    throw new Error('Failed to retrieve newly saved analysis.');
  }
  return saved;
}

export function listFoodAnalyses(query?: string): FoodAnalysisRecord[] {
  let rows: RawFoodAnalysisRow[];
  if (query && query.trim().length > 0) {
    const q = `%${query.trim().toLowerCase()}%`;
    rows = db
      .prepare(`
        SELECT * FROM FoodAnalysis
        WHERE lower(product_name) LIKE ?
           OR lower(COALESCE(brand_name, '')) LIKE ?
           OR lower(ingredients) LIKE ?
           OR lower(extracted_text) LIKE ?
        ORDER BY id DESC
      `)
      .all(q, q, q, q) as unknown as RawFoodAnalysisRow[];
  } else {
    rows = db
      .prepare('SELECT * FROM FoodAnalysis ORDER BY id DESC')
      .all() as unknown as RawFoodAnalysisRow[];
  }
  return rows.map(hydrateAnalysis);
}

export function getFoodAnalysisById(id: number): FoodAnalysisRecord | null {
  const row = db
    .prepare('SELECT * FROM FoodAnalysis WHERE id = ?')
    .get(id) as unknown as RawFoodAnalysisRow | undefined;
  return row ? hydrateAnalysis(row) : null;
}

export function deleteFoodAnalysisById(id: number): { deleted: boolean; imagePath: string | null } {
  const existing = getFoodAnalysisById(id);
  if (!existing) {
    return { deleted: false, imagePath: null };
  }
  db.prepare('DELETE FROM FoodAnalysis WHERE id = ?').run(id);
  return { deleted: true, imagePath: existing.image_path };
}

export function insertProductComparison(input: {
  product_a_id: number;
  product_b_id: number;
  preferences: string[];
  comparison_result: ProductComparisonResult;
}): ProductComparisonRecord {
  const createdAt = new Date().toISOString();
  const result = db
    .prepare(`
      INSERT INTO ProductComparison (product_a_id, product_b_id, preferences, comparison_result, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(
      input.product_a_id,
      input.product_b_id,
      JSON.stringify(input.preferences),
      JSON.stringify(input.comparison_result),
      createdAt
    );

  const id = Number(result.lastInsertRowid);
  return {
    id,
    product_a_id: input.product_a_id,
    product_b_id: input.product_b_id,
    preferences: input.preferences,
    comparison_result: input.comparison_result,
    created_at: createdAt,
    productA: getFoodAnalysisById(input.product_a_id) ?? undefined,
    productB: getFoodAnalysisById(input.product_b_id) ?? undefined,
  };
}

export function listRecentComparisons(limit = 10): ProductComparisonRecord[] {
  const rows = db
    .prepare('SELECT * FROM ProductComparison ORDER BY id DESC LIMIT ?')
    .all(limit) as unknown as Array<{
      id: number;
      product_a_id: number;
      product_b_id: number;
      preferences: string;
      comparison_result: string;
      created_at: string;
    }>;

  return rows.map((row) => ({
    id: row.id,
    product_a_id: row.product_a_id,
    product_b_id: row.product_b_id,
    preferences: parseJsonSafe<string[]>(row.preferences, []),
    comparison_result: parseJsonSafe<ProductComparisonResult>(
      row.comparison_result,
      {} as ProductComparisonResult
    ),
    created_at: row.created_at,
    productA: getFoodAnalysisById(row.product_a_id) ?? undefined,
    productB: getFoodAnalysisById(row.product_b_id) ?? undefined,
  }));
}

export function insertChatMessage(input: {
  analysis_id: number | null;
  user_message: string;
  ai_response: string;
}): ChatMessageRecord {
  const createdAt = new Date().toISOString();
  const result = db
    .prepare(`
      INSERT INTO ChatHistory (analysis_id, user_message, ai_response, created_at)
      VALUES (?, ?, ?, ?)
    `)
    .run(input.analysis_id, input.user_message, input.ai_response, createdAt);

  return {
    id: Number(result.lastInsertRowid),
    analysis_id: input.analysis_id,
    user_message: input.user_message,
    ai_response: input.ai_response,
    created_at: createdAt,
  };
}

export function listChatHistory(analysisId?: number | null): ChatMessageRecord[] {
  if (analysisId !== undefined && analysisId !== null) {
    return db
      .prepare('SELECT * FROM ChatHistory WHERE analysis_id = ? ORDER BY id ASC')
      .all(analysisId) as unknown as ChatMessageRecord[];
  }
  return db
    .prepare('SELECT * FROM ChatHistory ORDER BY id ASC LIMIT 60')
    .all() as unknown as ChatMessageRecord[];
}

export function clearChatHistory(analysisId?: number | null): number {
  if (analysisId !== undefined && analysisId !== null) {
    const res = db.prepare('DELETE FROM ChatHistory WHERE analysis_id = ?').run(analysisId);
    return Number(res.changes);
  }
  const res = db.prepare('DELETE FROM ChatHistory').run();
  return Number(res.changes);
}

export function getDashboardSummary(): DashboardSummary {
  const analyses = listFoodAnalyses();
  const totalComparedRow = db
    .prepare('SELECT COUNT(*) as count FROM ProductComparison')
    .get() as unknown as { count: number };
  const totalChatRow = db
    .prepare('SELECT COUNT(*) as count FROM ChatHistory')
    .get() as unknown as { count: number };

  let totalAllergenAlerts = 0;
  let proteinSum = 0;
  let proteinCount = 0;
  let carbsSum = 0;
  let carbsCount = 0;
  let fatsSum = 0;
  let fatsCount = 0;
  let sugarSum = 0;
  let sugarCount = 0;
  let sodiumSum = 0;
  let sodiumCount = 0;

  for (const item of analyses) {
    const allergenCount =
      (item.allergen_data.explicitAllergens?.length || 0) +
      (item.allergen_data.crossContaminationWarnings?.length || 0);
    if (allergenCount > 0) {
      totalAllergenAlerts += allergenCount;
    }

    const n = item.nutrition_data;
    if (typeof n.proteinG === 'number') {
      proteinSum += n.proteinG;
      proteinCount++;
    }
    if (typeof n.totalCarbsG === 'number') {
      carbsSum += n.totalCarbsG;
      carbsCount++;
    }
    if (typeof n.totalFatG === 'number') {
      fatsSum += n.totalFatG;
      fatsCount++;
    }
    if (typeof n.totalSugarG === 'number') {
      sugarSum += n.totalSugarG;
      sugarCount++;
    }
    if (typeof n.sodiumMg === 'number') {
      sodiumSum += n.sodiumMg;
      sodiumCount++;
    }
  }

  // Group analyses by date (last 7 entries or days) for activity series
  const countsByDay = new Map<string, number>();
  for (const item of [...analyses].reverse()) {
    const day = item.created_at.slice(0, 10);
    countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
  }
  const activitySeries = Array.from(countsByDay.entries())
    .slice(-7)
    .map(([day, count]) => ({
      label: day.slice(5),
      analyses: count,
    }));

  const proteinAvgG = proteinCount ? Number((proteinSum / proteinCount).toFixed(1)) : 0;
  const carbsAvgG = carbsCount ? Number((carbsSum / carbsCount).toFixed(1)) : 0;
  const fatsAvgG = fatsCount ? Number((fatsSum / fatsCount).toFixed(1)) : 0;
  const sugarAvgG = sugarCount ? Number((sugarSum / sugarCount).toFixed(1)) : 0;
  const sodiumAvgMg = sodiumCount ? Math.round(sodiumSum / sodiumCount) : 0;

  let smartTip =
    'Scan your first packaged food label to get personalized, evidence-based nutrition and ingredient tips.';
  if (analyses.length > 0) {
    if (sodiumAvgMg >= 500) {
      smartTip =
        'Your recent scanned products average over 500 mg of sodium per serving. Compare nutrition panels per 100 g to spot lower-sodium options.';
    } else if (sugarAvgG >= 15) {
      smartTip =
        'Several analyzed products contain notable total sugars. Check the ingredient list for syrups, invert sugar, or maltodextrin near the top.';
    } else if (totalAllergenAlerts > 0) {
      smartTip =
        'Allergen notices were detected across your scanned labels. Always verify both explicit allergen statements and cross-contamination warnings.';
    } else {
      smartTip =
        'Ingredients are listed in descending order by weight—scanning the first three ingredients quickly reveals what makes up most of a food.';
    }
  }

  return {
    totalProductsAnalyzed: analyses.length,
    totalProductsCompared: Number(totalComparedRow?.count ?? 0),
    totalAllergenAlerts,
    totalChatQueries: Number(totalChatRow?.count ?? 0),
    recentAnalyses: analyses.slice(0, 5),
    nutritionOverview: {
      proteinAvgG,
      carbsAvgG,
      fatsAvgG,
      sugarAvgG,
      sodiumAvgMg,
      sampleCount: analyses.length,
    },
    smartTip,
    activitySeries,
  };
}
