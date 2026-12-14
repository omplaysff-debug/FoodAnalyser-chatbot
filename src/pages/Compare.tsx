import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FoodUploader from '../components/FoodUploader';
import {
  compareProducts,
  extractApiError,
  getAnalysisHistory,
  getRecentComparisons,
} from '../services/api';
import type { FoodAnalysisRecord, ProductComparisonRecord } from '../types/foodlens';

const PREFERENCE_OPTIONS = [
  'Lower sugar',
  'Lower sodium',
  'Higher protein',
  'Higher fibre',
  'Vegetarian preference',
];

const ALLERGEN_AVOID_OPTIONS = [
  'Peanuts',
  'Milk',
  'Soy',
  'Wheat',
  'Gluten',
  'Tree nuts',
  'Eggs',
];

export default function Compare() {
  const [searchParams] = useSearchParams();
  const initialA = searchParams.get('productA') || '';

  const [history, setHistory] = useState<FoodAnalysisRecord[]>([]);
  const [recentComparisons, setRecentComparisons] = useState<ProductComparisonRecord[]>([]);

  const [modeA, setModeA] = useState<'saved' | 'upload'>('saved');
  const [modeB, setModeB] = useState<'saved' | 'upload'>('saved');
  const [productAId, setProductAId] = useState<string>(initialA);
  const [productBId, setProductBId] = useState<string>('');
  const [fileA, setFileA] = useState<File | null>(null);
  const [previewA, setPreviewA] = useState<string | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [previewB, setPreviewB] = useState<string | null>(null);

  const [preferences, setPreferences] = useState<string[]>(['Lower sugar', 'Lower sodium']);
  const [avoidAllergens, setAvoidAllergens] = useState<string[]>([]);

  const [isComparing, setIsComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProductComparisonRecord | null>(null);

  const loadData = async () => {
    try {
      const [analyses, comps] = await Promise.all([
        getAnalysisHistory(),
        getRecentComparisons(),
      ]);
      setHistory(analyses);
      setRecentComparisons(comps);
      if (!initialA && analyses.length >= 2) {
        setProductAId((prev) => prev || String(analyses[0].id));
        setProductBId((prev) => prev || String(analyses[1].id));
      } else if (analyses.length < 2) {
        setModeA(analyses.length === 1 ? 'saved' : 'upload');
        setModeB('upload');
      }
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleCompare = async () => {
    setError(null);

    const hasA = modeA === 'upload' ? Boolean(fileA) : Boolean(productAId);
    const hasB = modeB === 'upload' ? Boolean(fileB) : Boolean(productBId);
    if (!hasA || !hasB) {
      setError('Please select or upload both Product A and Product B before comparing.');
      return;
    }

    try {
      setIsComparing(true);
      const comparison = await compareProducts({
        productAId: modeA === 'saved' ? Number(productAId) : undefined,
        productBId: modeB === 'saved' ? Number(productBId) : undefined,
        imageA: modeA === 'upload' && fileA ? fileA : undefined,
        imageB: modeB === 'upload' && fileB ? fileB : undefined,
        preferences,
        avoidAllergens,
      });
      setResult(comparison);
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setIsComparing(false);
    }
  };

  const r = result?.comparison_result;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2417]">
          Compare Food Products
        </h1>
        <p className="mt-1 text-sm text-emerald-950/70">
          Compare two packaged foods side-by-side with per-100g/ml normalization, ingredient differences, allergen conflicts, and personalized match criteria.
        </p>
      </div>

      {/* Setup Card */}
      <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Product A */}
          <div className="rounded-2xl border border-emerald-950/10 bg-[#F7FAF7] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0F2417]">Product A</h2>
              <div className="flex items-center gap-1 rounded-lg bg-white p-1 border border-emerald-950/10">
                <button
                  type="button"
                  onClick={() => setModeA('saved')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    modeA === 'saved' ? 'bg-[#0B4F24] text-white' : 'text-emerald-950/70'
                  }`}
                >
                  Saved Report
                </button>
                <button
                  type="button"
                  onClick={() => setModeA('upload')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    modeA === 'upload' ? 'bg-[#0B4F24] text-white' : 'text-emerald-950/70'
                  }`}
                >
                  Upload Label
                </button>
              </div>
            </div>

            {modeA === 'saved' ? (
              <div className="space-y-2">
                <label htmlFor="select-a" className="block text-xs font-medium text-emerald-950/70">
                  Choose an analyzed product
                </label>
                <select
                  id="select-a"
                  value={productAId}
                  onChange={(e) => setProductAId(e.target.value)}
                  className="w-full rounded-xl border border-emerald-950/15 bg-white px-3.5 py-2.5 text-sm text-[#0F2417] focus:border-[#0B4F24] focus:outline-none"
                >
                  <option value="">-- Select Product A --</option>
                  {history.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.product_name} ({item.serving_size || 'Serving unlisted'})
                    </option>
                  ))}
                </select>
                {history.length === 0 && (
                  <p className="text-xs text-emerald-950/60">
                    No saved products yet—switch to &ldquo;Upload Label&rdquo; to scan Product A directly.
                  </p>
                )}
              </div>
            ) : (
              <FoodUploader
                compact
                label="Upload Product A Label"
                previewUrl={previewA}
                onFileSelected={(file) => {
                  if (previewA?.startsWith('blob:')) URL.revokeObjectURL(previewA);
                  setFileA(file);
                  setPreviewA(URL.createObjectURL(file));
                }}
                onClear={() => {
                  if (previewA?.startsWith('blob:')) URL.revokeObjectURL(previewA);
                  setFileA(null);
                  setPreviewA(null);
                }}
                disabled={isComparing}
              />
            )}
          </div>

          {/* Product B */}
          <div className="rounded-2xl border border-emerald-950/10 bg-[#F7FAF7] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0F2417]">Product B</h2>
              <div className="flex items-center gap-1 rounded-lg bg-white p-1 border border-emerald-950/10">
                <button
                  type="button"
                  onClick={() => setModeB('saved')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    modeB === 'saved' ? 'bg-[#0B4F24] text-white' : 'text-emerald-950/70'
                  }`}
                >
                  Saved Report
                </button>
                <button
                  type="button"
                  onClick={() => setModeB('upload')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    modeB === 'upload' ? 'bg-[#0B4F24] text-white' : 'text-emerald-950/70'
                  }`}
                >
                  Upload Label
                </button>
              </div>
            </div>

            {modeB === 'saved' ? (
              <div className="space-y-2">
                <label htmlFor="select-b" className="block text-xs font-medium text-emerald-950/70">
                  Choose an analyzed product
                </label>
                <select
                  id="select-b"
                  value={productBId}
                  onChange={(e) => setProductBId(e.target.value)}
                  className="w-full rounded-xl border border-emerald-950/15 bg-white px-3.5 py-2.5 text-sm text-[#0F2417] focus:border-[#0B4F24] focus:outline-none"
                >
                  <option value="">-- Select Product B --</option>
                  {history.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.product_name} ({item.serving_size || 'Serving unlisted'})
                    </option>
                  ))}
                </select>
                {history.length === 0 && (
                  <p className="text-xs text-emerald-950/60">
                    No saved products yet—switch to &ldquo;Upload Label&rdquo; to scan Product B directly.
                  </p>
                )}
              </div>
            ) : (
              <FoodUploader
                compact
                label="Upload Product B Label"
                previewUrl={previewB}
                onFileSelected={(file) => {
                  if (previewB?.startsWith('blob:')) URL.revokeObjectURL(previewB);
                  setFileB(file);
                  setPreviewB(URL.createObjectURL(file));
                }}
                onClear={() => {
                  if (previewB?.startsWith('blob:')) URL.revokeObjectURL(previewB);
                  setFileB(null);
                  setPreviewB(null);
                }}
                disabled={isComparing}
              />
            )}
          </div>
        </div>

        {/* User Preferences */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-emerald-950/8 pt-5">
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-emerald-950/60 mb-2.5">
              Your Nutrition Preferences
            </span>
            <div className="flex flex-wrap gap-2">
              {PREFERENCE_OPTIONS.map((pref) => {
                const active = preferences.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => toggleItem(preferences, pref, setPreferences)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0B4F24] bg-[#0B4F24] text-white'
                        : 'border-emerald-950/15 bg-white text-[#0F2417] hover:bg-emerald-50'
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-emerald-950/60 mb-2.5">
              Avoid Specific Allergens
            </span>
            <div className="flex flex-wrap gap-2">
              {ALLERGEN_AVOID_OPTIONS.map((allergen) => {
                const active = avoidAllergens.includes(allergen);
                return (
                  <button
                    key={allergen}
                    type="button"
                    onClick={() => toggleItem(avoidAllergens, allergen, setAvoidAllergens)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-red-700 bg-red-700 text-white'
                        : 'border-emerald-950/15 bg-white text-[#0F2417] hover:bg-red-50'
                    }`}
                  >
                    {allergen}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={isComparing}
            onClick={handleCompare}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-6 py-3 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing &amp; Comparing...</span>
              </>
            ) : (
              <>
                <Scale className="h-4 w-4" />
                <span>Compare Products</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Comparison Results */}
      {result && r && (
        <section className="space-y-6">
          {/* AI Reasoning Banner */}
          <div className="rounded-3xl border border-[#0B4F24]/20 bg-[#EEF8F0] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F2417]">
                Comparison Summary: {result.productA?.product_name} vs. {result.productB?.product_name}
              </h2>
              <span className="text-xs font-mono font-medium text-[#0B4F24]">
                Basis: {r.normalizationBasis}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#1F3A28]">{r.summaryExplanation}</p>
            <p className="text-sm leading-relaxed text-[#0F2417] font-medium">
              {r.preferenceMatchReasoning}
            </p>
            {r.normalizationWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{r.normalizationWarning}</span>
              </div>
            )}
          </div>

          {/* Side-by-Side Nutrition Table */}
          <div className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden">
            <div className="border-b border-emerald-950/10 px-6 py-4">
              <h3 className="font-display text-base font-bold text-[#0F2417]">
                Side-by-Side Nutritional Comparison
              </h3>
              <p className="text-xs text-emerald-950/60">
                Serving sizes: Product A ({result.productA?.serving_size || 'unlisted'}) · Product B ({result.productB?.serving_size || 'unlisted'})
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7FAF7] text-xs font-semibold text-emerald-950/70">
                  <tr>
                    <th className="px-5 py-3">Nutrient</th>
                    <th className="px-4 py-3 text-right">Product A (Serving)</th>
                    <th className="px-4 py-3 text-right">Product B (Serving)</th>
                    <th className="px-4 py-3 text-right bg-[#EDF7F0] text-[#0B4F24]">
                      Product A (Per 100g/ml)
                    </th>
                    <th className="px-4 py-3 text-right bg-[#EDF7F0] text-[#0B4F24]">
                      Product B (Per 100g/ml)
                    </th>
                    <th className="px-5 py-3">Key Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/8">
                  {r.nutritionComparisonRows.map((row) => (
                    <tr key={row.nutrient} className="hover:bg-[#F9FCF9]">
                      <td className="px-5 py-3 font-medium text-[#0F2417]">
                        {row.nutrient} <span className="text-xs text-emerald-950/50">({row.unit})</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {row.productAPerServing ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {row.productBPerServing ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B4F24] bg-[#F5FBF6] tabular-nums">
                        {row.productAPer100 ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B4F24] bg-[#F5FBF6] tabular-nums">
                        {row.productBPer100 ?? '—'}
                      </td>
                      <td className="px-5 py-3 text-xs text-emerald-950/75">
                        {row.differenceNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ingredient & Allergen Differences */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-[#0F2417]">
                Ingredient Differences
              </h3>
              <div className="space-y-3 text-xs leading-relaxed">
                <div>
                  <span className="font-bold text-[#0B4F24]">Only in Product A: </span>
                  <span className="text-[#1F3A28]">
                    {r.ingredientDifferences.onlyInA.join(', ') || 'None'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-[#0B4F24]">Only in Product B: </span>
                  <span className="text-[#1F3A28]">
                    {r.ingredientDifferences.onlyInB.join(', ') || 'None'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-[#0F2417]">Shared Key Ingredients: </span>
                  <span className="text-[#1F3A28]">
                    {r.ingredientDifferences.sharedKeyIngredients.join(', ') || 'None'}
                  </span>
                </div>
                <div className="border-t border-emerald-950/8 pt-3 space-y-1">
                  <p><strong>Product A Additives:</strong> {r.ingredientDifferences.additiveSummaryA}</p>
                  <p><strong>Product B Additives:</strong> {r.ingredientDifferences.additiveSummaryB}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4.5 w-4.5 text-amber-700" />
                <h3 className="font-display text-base font-bold text-[#0F2417]">
                  Allergen Comparison
                </h3>
              </div>
              {r.allergenComparison.preferenceConflictWarning && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  {r.allergenComparison.preferenceConflictWarning}
                </div>
              )}
              <div className="space-y-2 text-xs leading-relaxed text-[#1F3A28]">
                <p>
                  <strong>Only in Product A:</strong>{' '}
                  {r.allergenComparison.onlyInA.join(', ') || 'None'}
                </p>
                <p>
                  <strong>Only in Product B:</strong>{' '}
                  {r.allergenComparison.onlyInB.join(', ') || 'None'}
                </p>
                <p>
                  <strong>Present in Both:</strong>{' '}
                  {r.allergenComparison.inBoth.join(', ') || 'None'}
                </p>
              </div>
            </div>
          </div>

          {/* 9. PRODUCT ALTERNATIVE SUGGESTIONS — "Find a Better Match" */}
          <div className="rounded-3xl border border-emerald-950/10 bg-white p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <Compass className="h-5 w-5 text-[#0B4F24]" />
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F2417]">
                  Find a Better Match
                </h2>
                <p className="text-xs text-emerald-950/65">
                  Evidence-based label criteria to look for in alternative products matching your preferences (without fabricated brand claims).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {r.betterMatchCriteria.map((criterion) => (
                <div
                  key={criterion.criterionTitle}
                  className="rounded-2xl border border-emerald-950/10 bg-[#F7FAF7] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#0F2417]">
                      {criterion.criterionTitle}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#0B4F24] shrink-0">
                      {criterion.targetValue}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#1F3A28]">{criterion.whyItMatters}</p>
                  <div className="flex items-start gap-1.5 text-xs text-emerald-950/75 pt-1">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A] mt-0.5" />
                    <span>{criterion.howToCheckLabel}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recent Saved Comparisons */}
      {recentComparisons.length > 0 && (
        <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-[#0F2417]">Recent Comparisons</h2>
          <div className="divide-y divide-emerald-950/8">
            {recentComparisons.map((comp) => (
              <div
                key={comp.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="text-sm">
                  <span className="font-semibold text-[#0F2417]">
                    {comp.productA?.product_name || `Product #${comp.product_a_id}`}
                  </span>
                  <span className="mx-2 text-emerald-950/45">vs</span>
                  <span className="font-semibold text-[#0F2417]">
                    {comp.productB?.product_name || `Product #${comp.product_b_id}`}
                  </span>
                  <div className="text-xs text-emerald-950/60 mt-0.5 tabular-nums">
                    {new Date(comp.created_at).toLocaleString()}
                    {comp.preferences.length > 0 && ` · ${comp.preferences.join(', ')}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResult(comp)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4F24] hover:underline whitespace-nowrap"
                >
                  <span>Load Comparison</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
