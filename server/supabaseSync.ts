import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ChatMessageRecord,
  FoodAnalysisRecord,
  ProductComparisonRecord,
} from '../src/types/foodlens.ts';

const SUPABASE_URL =
  process.env.SUPABASE_URL || 'https://eqlzjdxbibxidlmuueer.supabase.co';
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_qXUDJK3cAKgvKLf9QcbHSQ_A80yhwO7';

let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseClient;
}

export async function syncUserSignupToSupabase(user: {
  id: number;
  username: string;
  fullName: string;
  email: string;
  createdAt: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const { error: profileErr } = await supabase.from('user_profiles').insert({
      local_user_id: user.id,
      username: user.username,
      full_name: user.fullName,
      email: user.email,
      created_at: user.createdAt,
    });
    if (profileErr) {
      console.warn('[Supabase sync] user_profiles insert skipped:', profileErr.message);
    }

    const { error: logErr } = await supabase.from('login_logs').insert({
      local_user_id: user.id,
      username: user.username,
      email: user.email,
      event_type: 'signup',
      created_at: user.createdAt,
    });
    if (logErr) {
      console.warn('[Supabase sync] login_logs signup insert skipped:', logErr.message);
    }
  } catch (err) {
    console.warn('[Supabase sync] signup sync error:', err instanceof Error ? err.message : err);
  }
}

export async function syncUserLoginToSupabase(user: {
  id: number;
  username: string;
  email: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const { error } = await supabase.from('login_logs').insert({
      local_user_id: user.id,
      username: user.username,
      email: user.email,
      event_type: 'login',
      created_at: new Date().toISOString(),
    });
    if (error) {
      console.warn('[Supabase sync] login_logs login insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase sync] login sync error:', err instanceof Error ? err.message : err);
  }
}

export async function syncFoodAnalysisToSupabase(
  record: FoodAnalysisRecord,
  user?: { userId: number; username: string; email: string } | null
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const { error } = await supabase.from('food_analyses').insert({
      local_analysis_id: record.id,
      user_id: user?.userId ?? null,
      username: user?.username ?? null,
      user_email: user?.email ?? null,
      product_name: record.product_name,
      brand_name: record.brand_name,
      serving_size: record.serving_size,
      serving_size_grams: record.serving_size_grams,
      serving_unit: record.serving_unit,
      image_path: record.image_path,
      extracted_text: record.extracted_text,
      ingredients: record.ingredients,
      nutrition_data: record.nutrition_data,
      ingredient_analysis: record.ingredient_analysis,
      allergen_data: record.allergen_data,
      insights_data: record.insights_data,
      prior_conclusion: record.insights_data?.priorConclusion ?? null,
      created_at: record.created_at,
    });
    if (error) {
      console.warn('[Supabase sync] food_analyses insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase sync] food_analyses sync error:', err instanceof Error ? err.message : err);
  }
}

export async function syncComparisonToSupabase(
  comparison: ProductComparisonRecord,
  user?: { userId: number; username: string; email: string } | null
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const { error } = await supabase.from('product_comparisons').insert({
      local_comparison_id: comparison.id,
      user_id: user?.userId ?? null,
      username: user?.username ?? null,
      user_email: user?.email ?? null,
      product_a_id: comparison.product_a_id,
      product_b_id: comparison.product_b_id,
      product_a_name: comparison.productA?.product_name ?? null,
      product_b_name: comparison.productB?.product_name ?? null,
      preferences: comparison.preferences,
      comparison_result: comparison.comparison_result,
      created_at: comparison.created_at,
    });
    if (error) {
      console.warn('[Supabase sync] product_comparisons insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase sync] comparison sync error:', err instanceof Error ? err.message : err);
  }
}

export async function syncChatMessageToSupabase(
  chat: ChatMessageRecord,
  user?: { userId: number; username: string; email: string } | null
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const { error } = await supabase.from('chat_history').insert({
      local_chat_id: chat.id,
      user_id: user?.userId ?? null,
      username: user?.username ?? null,
      user_email: user?.email ?? null,
      analysis_id: chat.analysis_id,
      user_message: chat.user_message,
      ai_response: chat.ai_response,
      created_at: chat.created_at,
    });
    if (error) {
      console.warn('[Supabase sync] chat_history insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase sync] chat sync error:', err instanceof Error ? err.message : err);
  }
}
