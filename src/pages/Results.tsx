import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  FileText,
  Info,
  Scale,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AllergenAlert from '../components/AllergenAlert';
import IngredientCard from '../components/IngredientCard';
import NutritionChart from '../components/NutritionChart';
import { extractApiError, getAnalysisById } from '../services/api';
import type { FoodAnalysisRecord } from '../types/foodlens';

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<FoodAnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showRawOcr, setShowRawOcr] = useState(false);

  useEffect(() => {
    let active = true;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setError('Invalid analysis report ID.');
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        const data = await getAnalysisById(numericId);
        if (active) setRecord(data);
      } catch (err) {
        if (active) setError(extractApiError(err));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const categories = useMemo(() => {
    if (!record) return ['All'];
    const unique = Array.from(
      new Set(record.ingredient_analysis.map((item) => item.category))
    );
    return ['All', ...unique];
  }, [record]);

  const filteredIngredients = useMemo(() => {
    if (!record) return [];
    if (selectedCategory === 'All') return record.ingredient_analysis;
    return record.ingredient_analysis.filter((item) => item.category === selectedCategory);
  }, [record, selectedCategory]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 rounded-xl bg-emerald-950/8 animate-pulse" />
        <div className="h-48 rounded-2xl bg-white border border-emerald-950/10 animate-pulse" />
        <div className="h-64 rounded-2xl bg-white border border-emerald-950/10 animate-pulse" />
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-3">
        <div className="flex items-center gap-2 text-red-800 font-semibold">
          <AlertCircle className="h-5 w-5" />
          <span>{error || 'Analysis report could not be loaded.'}</span>
        </div>
        <Link
          to="/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2 text-xs font-semibold text-white"
        >
          <span>Scan a New Food Label</span>
        </Link>
      </div>
    );
  }

  const n = record.nutrition_data;
  const nutritionRows = [
    { label: 'Energy', value: n.energyKj !== null ? `${n.energyKj} kJ` : null },
    { label: 'Calories', value: n.caloriesKcal !== null ? `${n.caloriesKcal} kcal` : null },
    { label: 'Protein', value: n.proteinG !== null ? `${n.proteinG} g` : null },
    { label: 'Total Carbohydrates', value: n.totalCarbsG !== null ? `${n.totalCarbsG} g` : null },
    { label: 'Total Sugar', value: n.totalSugarG !== null ? `${n.totalSugarG} g` : null },
    { label: 'Added Sugar', value: n.addedSugarG !== null ? `${n.addedSugarG} g` : null },
    { label: 'Total Fat', value: n.totalFatG !== null ? `${n.totalFatG} g` : null },
    { label: 'Saturated Fat', value: n.saturatedFatG !== null ? `${n.saturatedFatG} g` : null },
    { label: 'Trans Fat', value: n.transFatG !== null ? `${n.transFatG} g` : null },
    { label: 'Dietary Fibre', value: n.dietaryFibreG !== null ? `${n.dietaryFibreG} g` : null },
    { label: 'Sodium', value: n.sodiumMg !== null ? `${n.sodiumMg} mg` : null },
  ];

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/history"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B4F24] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to History</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/compare?productA=${record.id}`}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-950/15 bg-white px-4 py-2 text-xs font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors whitespace-nowrap"
          >
            <Scale className="h-3.5 w-3.5 text-[#0B4F24]" />
            <span>Compare Product</span>
          </Link>
          <Link
            to={`/chat?analysisId=${record.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083D1B] transition-colors whitespace-nowrap"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Ask AI Assistant</span>
          </Link>
        </div>
      </div>

      {/* A. PRODUCT INFORMATION */}
      <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-4 rounded-2xl border border-emerald-950/10 bg-[#F7FAF7] overflow-hidden">
            <img
              src={record.image_path}
              alt={record.product_name}
              className="w-full h-64 object-contain p-2"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="md:col-span-8 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-950/60 tabular-nums">
                {record.brand_name && (
                  <>
                    <span className="font-semibold text-[#0B4F24]">{record.brand_name}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  Analyzed {new Date(record.created_at).toLocaleString()}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Readability: <strong className="capitalize text-[#0F2417]">{record.insights_data.labelConfidence}</strong>
                </span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F2417]">
                {record.product_name}
              </h1>
              <p className="mt-1 text-sm text-emerald-950/75">
                Serving size:{' '}
                <strong className="font-mono text-[#0F2417]">
                  {n.servingSize || 'Not specified on label'}
                </strong>
                {n.basisLabel ? ` (${n.basisLabel})` : ''}
              </p>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-950/55 mb-2">
                Extracted Ingredient List ({record.ingredients.length})
              </h2>
              {record.ingredients.length > 0 ? (
                <p className="rounded-2xl bg-[#F7FAF7] border border-emerald-950/8 p-4 text-sm leading-relaxed text-[#1F3A28]">
                  {record.ingredients.join(', ')}
                </p>
              ) : (
                <p className="text-sm text-amber-800">
                  No clear ingredient list could be extracted from the uploaded image.
                </p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowRawOcr((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F24] hover:underline"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{showRawOcr ? 'Hide Raw OCR Text' : 'View Raw OCR Text'}</span>
              </button>
              {showRawOcr && (
                <pre className="mt-2 max-h-40 overflow-auto rounded-xl border border-emerald-950/10 bg-[#F7FAF7] p-3 font-mono text-xs text-emerald-950/80 whitespace-pre-wrap">
                  {record.extracted_text}
                </pre>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* PRIOR CONCLUSION (PROS & CONS), BENEFITS & RISK FACTORS */}
      {(record.insights_data.priorConclusion ||
        (record.insights_data.pros && record.insights_data.pros.length > 0) ||
        (record.insights_data.cons && record.insights_data.cons.length > 0) ||
        (record.insights_data.benefits && record.insights_data.benefits.length > 0) ||
        (record.insights_data.riskFactors && record.insights_data.riskFactors.length > 0)) && (
        <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-[#0B4F24]" />
              <h2 className="font-display text-xl font-bold text-[#0F2417]">
                Prior Conclusion (Pros &amp; Cons)
              </h2>
            </div>
            {record.insights_data.priorConclusion && (
              <p className="rounded-2xl border border-emerald-950/10 bg-[#EFF8F1] p-4 text-sm leading-relaxed text-[#0F2417]">
                {record.insights_data.priorConclusion}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Pros */}
            <div className="rounded-2xl border border-emerald-950/10 bg-[#F7FAF7] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B4F24]">
                <ThumbsUp className="h-4 w-4 shrink-0" />
                <span>Pros</span>
              </div>
              {record.insights_data.pros && record.insights_data.pros.length > 0 ? (
                <ul className="space-y-2.5">
                  {record.insights_data.pros.map((pro, idx) => (
                    <li key={`${pro.title}-${idx}`} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] mt-0.5" />
                      <div>
                        <div className="font-semibold text-[#0F2417]">{pro.title}</div>
                        <p className="text-xs leading-relaxed text-[#1F3A28]/85 mt-0.5">
                          {pro.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-950/60">No notable pros identified from the label.</p>
              )}
            </div>

            {/* Cons */}
            <div className="rounded-2xl border border-amber-200/80 bg-[#FFFBF5] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <ThumbsDown className="h-4 w-4 shrink-0" />
                <span>Cons</span>
              </div>
              {record.insights_data.cons && record.insights_data.cons.length > 0 ? (
                <ul className="space-y-2.5">
                  {record.insights_data.cons.map((con, idx) => (
                    <li key={`${con.title}-${idx}`} className="flex items-start gap-2.5 text-sm">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                      <div>
                        <div className="font-semibold text-[#0F2417]">{con.title}</div>
                        <p className="text-xs leading-relaxed text-amber-950/80 mt-0.5">
                          {con.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-amber-900/70">No major drawbacks flagged from the printed label.</p>
              )}
            </div>
          </div>

          {/* Detailed Benefits & Risk Factors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B4F24]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Benefits</span>
              </div>
              {record.insights_data.benefits && record.insights_data.benefits.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-[#1F3A28]">
                  {record.insights_data.benefits.map((benefit, idx) => (
                    <li key={idx}>{benefit}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-950/60">No specific nutritional benefits detailed.</p>
              )}
            </div>

            <div className="rounded-2xl border border-red-200/80 bg-white p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-red-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Risk Factors &amp; Cautions</span>
              </div>
              {record.insights_data.riskFactors && record.insights_data.riskFactors.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-[#1F3A28]">
                  {record.insights_data.riskFactors.map((risk, idx) => (
                    <li key={idx}>{risk}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-950/60">No specific risk factors identified from the printed facts.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* C. ALLERGEN DETECTION */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#0F2417]">Allergen Detection</h2>
        <AllergenAlert allergenData={record.allergen_data} />
      </section>

      {/* D. NUTRITION ANALYSIS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#0F2417]">Nutrition Analysis</h2>
          <span className="text-xs text-emerald-950/65">
            Values shown exactly as printed ({n.basisLabel || n.servingSize || 'serving basis unlisted'})
          </span>
        </div>

        <div className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-emerald-950/8">
            {nutritionRows.map((row) => (
              <div key={row.label} className="p-4">
                <div className="text-xs text-emerald-950/60">{row.label}</div>
                <div className="mt-1 font-mono text-base font-bold text-[#0F2417] tabular-nums">
                  {row.value ?? <span className="text-xs font-normal text-slate-400">Not listed</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <NutritionChart nutrition={n} />
      </section>

      {/* E. AI FOOD INSIGHTS */}
      <section className="rounded-3xl border border-emerald-950/10 bg-[#F3FAF4] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-[#0B4F24]" />
          <h2 className="font-display text-xl font-bold text-[#0F2417]">AI Food Insights</h2>
        </div>

        <p className="text-xs text-emerald-950/70">
          {record.insights_data.confidenceNote}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-[#0F2417]">
              Main Nutritional Observations
            </h3>
            <ul className="space-y-2 text-sm text-[#1F3A28]">
              {record.insights_data.mainObservations.map((obs) => (
                <li key={obs} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] mt-0.5" />
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-[#0F2417]">
              Key Nutrition &amp; Ingredient Notes
            </h3>
            <div className="space-y-2 text-sm text-[#1F3A28]">
              {record.insights_data.highSugarObservation && (
                <p><strong>Sugar:</strong> {record.insights_data.highSugarObservation}</p>
              )}
              {record.insights_data.highSodiumObservation && (
                <p><strong>Sodium:</strong> {record.insights_data.highSodiumObservation}</p>
              )}
              {record.insights_data.proteinAndFibreObservation && (
                <p><strong>Protein &amp; Fibre:</strong> {record.insights_data.proteinAndFibreObservation}</p>
              )}
              {record.insights_data.potentialAllergensSummary && (
                <p><strong>Allergens:</strong> {record.insights_data.potentialAllergensSummary}</p>
              )}
            </div>
          </div>
        </div>

        {record.insights_data.ingredientsWorthUnderstanding.length > 0 && (
          <div className="rounded-2xl border border-emerald-950/10 bg-white p-5">
            <h3 className="font-display text-sm font-bold text-[#0F2417] mb-2">
              Ingredients Worth Understanding
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-sm text-[#1F3A28]">
              {record.insights_data.ingredientsWorthUnderstanding.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {record.insights_data.missingLabelInformation.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <span className="font-bold">Missing or Unclear Label Information: </span>
              <span>{record.insights_data.missingLabelInformation.join(', ')}</span>
            </div>
          </div>
        )}
      </section>

      {/* B. INGREDIENT EXPLANATIONS */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F2417]">
              Ingredient-by-Ingredient Breakdown
            </h2>
            <p className="text-xs text-emerald-950/65">
              Categorized into food basics, preservatives, colours, sweeteners, flavour enhancers, emulsifiers, acidity regulators, and stabilizers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-emerald-950/10 p-1 rounded-xl">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#0B4F24] text-white'
                    : 'text-emerald-950/70 hover:bg-emerald-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredIngredients.map((item, index) => (
            <IngredientCard key={`${item.name}-${index}`} ingredient={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
