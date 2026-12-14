import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Lightbulb,
  Microscope,
  Play,
  Scale,
  ScanLine,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { extractApiError, getDashboardSummary } from '../services/api';
import type { DashboardSummary } from '../types/foodlens';

const OVERVIEW_COLORS = ['#0B4F24', '#22C55E', '#F59E0B', '#EF4444'];

const FEATURE_CARDS = [
  {
    title: 'AI Ingredient Analysis',
    description:
      'Breaks down complex food labels and Indian INS additive numbers into plain, evidence-based explanations.',
    icon: Microscope,
    to: '/analyze',
  },
  {
    title: 'Smart Nutrition Insights',
    description:
      'Extracts calories, sugars, fats, dietary fibre, and sodium into interactive charts with clear serving context.',
    icon: BarChart3,
    to: '/analyze',
  },
  {
    title: 'Allergen Detection',
    description:
      'Highlights peanuts, milk, soy, wheat, gluten, tree nuts, and eggs while separating trace cross-contamination warnings.',
    icon: ShieldAlert,
    to: '/analyze',
  },
  {
    title: 'Product Comparison',
    description:
      'Compares two packaged foods side-by-side normalized per 100 g or 100 ml against your personal nutrition goals.',
    icon: Scale,
    to: '/compare',
  },
  {
    title: 'AI Food Assistant',
    description:
      'Ask FoodLens AI Assistant about any scanned ingredient, additive code, or nutrition trade-off in simple English.',
    icon: Bot,
    to: '/chat',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01. Upload a food label',
    detail: 'Drop a photo, browse your gallery, or capture a packaged food label directly with your camera.',
  },
  {
    step: '02. AI extracts the ingredients',
    detail: 'Image preprocessing and OCR read the printed text, and you can review or edit it before analysis.',
  },
  {
    step: '03. Get understandable explanations',
    detail: 'Receive categorized ingredients, INS code context, allergen flags, and interactive nutrition charts.',
  },
  {
    step: '04. Compare and make informed decisions',
    detail: 'Put two products head-to-head per 100 g and chat with the AI assistant to choose smarter.',
  },
];

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await getDashboardSummary();
        if (active) setSummary(data);
      } catch (err) {
        if (active) setError(extractApiError(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const overviewChartData = summary
    ? [
        { name: 'Protein', value: summary.nutritionOverview.proteinAvgG },
        { name: 'Carbs', value: summary.nutritionOverview.carbsAvgG },
        { name: 'Fats', value: summary.nutritionOverview.fatsAvgG },
        { name: 'Sugar', value: summary.nutritionOverview.sugarAvgG },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-8">
      {/* Hero Banner matching FoodLens AI Dashboard Reference */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-950/10 bg-gradient-to-br from-[#EAF7EC] via-[#F2FAF3] to-[#DCF2E1] p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#0B3D1C] leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              Understand What&apos;s Really Inside Your Food.
            </h1>
            <p className="max-w-xl text-base sm:text-[17px] leading-relaxed text-[#1F4A2D]">
              Scan food labels, discover hidden ingredients and make informed food choices with AI.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-5 py-3 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors whitespace-nowrap"
              >
                <ScanLine className="h-4 w-4" />
                <span>Analyze Your Food</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-[#0B4F24]/25 bg-white/90 px-5 py-3 text-sm font-semibold text-[#0B4F24] hover:bg-white transition-colors whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Explore Features</span>
              </a>
            </div>
          </div>

          {/* Food Label Scanning Visual Showcase */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4 items-center">
              <div className="relative mx-auto w-full max-w-[210px] rounded-2xl border-2 border-[#0B4F24]/25 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#0B4F24] mb-2">
                  <span>LABEL SCAN</span>
                  <span>OCR + AI</span>
                </div>
                <div className="rounded-xl bg-[#F4FAF5] border border-emerald-950/10 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-[#0B4F24] text-white flex items-center justify-center shrink-0">
                      <Utensils className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F2417] truncate">Nutrition Facts</div>
                      <div className="text-[10px] text-emerald-900/60">Per 100g / Serving</div>
                    </div>
                  </div>
                  <div className="space-y-1 border-t border-emerald-950/10 pt-2 text-[10px] font-mono text-emerald-950/75">
                    <div className="flex justify-between"><span>Energy</span><span>kcal</span></div>
                    <div className="flex justify-between"><span>Total Sugar</span><span>g</span></div>
                    <div className="flex justify-between"><span>Sodium</span><span>mg</span></div>
                    <div className="flex justify-between"><span>Additives</span><span>INS</span></div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-950/10 bg-white/90 p-4 space-y-2.5">
                {[
                  'Ingredients Analyzed',
                  'Nutrition Facts',
                  'Allergen Alerts',
                  'Smart Insights',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-xs font-semibold text-[#0F2417]">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* 4-Column Dynamic KPI Strip */}
      <section aria-label="Dashboard Statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-emerald-950/10 bg-[#EDF9F0] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0B4F24] border border-emerald-950/8">
              <ScanLine className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-emerald-900/65">Saved in DB</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#0F2417] tabular-nums">
            {loading ? '—' : summary?.totalProductsAnalyzed ?? 0}
          </div>
          <div className="mt-1 text-xs font-medium text-[#1F4A2D]">Products Analyzed</div>
        </div>

        <div className="rounded-2xl border border-sky-950/10 bg-[#EFF6FF] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sky-700 border border-sky-950/8">
              <Scale className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-sky-900/65">Normalized 100g</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#0F2417] tabular-nums">
            {loading ? '—' : summary?.totalProductsCompared ?? 0}
          </div>
          <div className="mt-1 text-xs font-medium text-sky-950/80">Products Compared</div>
        </div>

        <div className="rounded-2xl border border-amber-950/10 bg-[#FFF7ED] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-amber-700 border border-amber-950/8">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-amber-900/65">Flagged items</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#0F2417] tabular-nums">
            {loading ? '—' : summary?.totalAllergenAlerts ?? 0}
          </div>
          <div className="mt-1 text-xs font-medium text-amber-950/80">Allergen Alerts</div>
        </div>

        <div className="rounded-2xl border border-purple-950/10 bg-[#F5F3FF] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-purple-700 border border-purple-950/8">
              <Bot className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-purple-900/65">FoodLens AI</span>
          </div>
          <div className="font-display text-3xl font-bold text-[#0F2417] tabular-nums">
            {loading ? '—' : summary?.totalChatQueries ?? 0}
          </div>
          <div className="mt-1 text-xs font-medium text-purple-950/80">Chat Queries</div>
        </div>
      </section>

      {/* Main Dashboard 2-Column Area: Recent Analysis + Nutrition Overview & Smart Tip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Analysis */}
        <div className="lg:col-span-7 rounded-2xl border border-emerald-950/10 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2.5">
              <Clock className="h-5 w-5 text-[#0B4F24]" />
              <h2 className="font-display text-lg font-bold text-[#0F2417]">Recent Analysis</h2>
            </div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4F24] hover:underline whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-xl bg-emerald-950/5 animate-pulse" />
              ))}
            </div>
          ) : summary && summary.recentAnalyses.length > 0 ? (
            <div className="divide-y divide-emerald-950/8">
              {summary.recentAnalyses.map((item) => {
                const allergensCount = item.allergen_data.explicitAllergens?.length ?? 0;
                const sodium = item.nutrition_data.sodiumMg;
                const sugar = item.nutrition_data.totalSugarG;
                const protein = item.nutrition_data.proteinG;

                return (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-emerald-950/10 bg-[#F4F8F4]">
                        <img
                          src={item.image_path}
                          alt={item.product_name}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#0F2417] truncate">
                          {item.product_name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-emerald-950/60 tabular-nums">
                          <span>
                            {new Date(item.created_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          {typeof sodium === 'number' && sodium >= 400 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-800 font-medium">
                                Sodium {sodium} mg
                              </span>
                            </>
                          )}
                          {typeof sugar === 'number' && sugar >= 12 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-orange-800 font-medium">
                                Sugar {sugar} g
                              </span>
                            </>
                          )}
                          {typeof protein === 'number' && protein >= 6 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#0B4F24] font-medium">
                                Protein {protein} g
                              </span>
                            </>
                          )}
                          {allergensCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                                <AlertTriangle className="h-3 w-3" />
                                {allergensCount} allergen{allergensCount > 1 ? 's' : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/results/${item.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>View Report</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F7FAF7] border border-emerald-950/8 p-8 text-center">
              <p className="font-display text-sm font-bold text-[#0F2417]">
                No food labels analyzed yet
              </p>
              <p className="mt-1 text-xs text-emerald-950/65 max-w-sm mx-auto">
                Upload a packaged food label or load one of our built-in label samples to populate your real-time dashboard.
              </p>
              <Link
                to="/analyze"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083D1B] transition-colors whitespace-nowrap"
              >
                <ScanLine className="h-3.5 w-3.5" />
                <span>Scan Your First Label</span>
              </Link>
            </div>
          )}
        </div>

        {/* Nutrition Overview & Smart Tip */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-emerald-950/10 bg-white p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#0B4F24]" />
                <h2 className="font-display text-lg font-bold text-[#0F2417]">
                  Nutrition Overview
                </h2>
              </div>
              <span className="text-xs text-emerald-950/60 tabular-nums">
                {summary ? `${summary.nutritionOverview.sampleCount} products` : ''}
              </span>
            </div>

            {summary && overviewChartData.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="relative h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={overviewChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={68}
                        paddingAngle={3}
                      >
                        {overviewChartData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={OVERVIEW_COLORS[idx % OVERVIEW_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => [`${val} g avg`, 'Per serving']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-base font-bold text-[#0F2417] tabular-nums">
                      Avg
                    </span>
                    <span className="text-[11px] text-emerald-950/60">per serving</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  {[
                    { label: 'Protein', val: `${summary.nutritionOverview.proteinAvgG}g`, color: '#0B4F24' },
                    { label: 'Carbs', val: `${summary.nutritionOverview.carbsAvgG}g`, color: '#22C55E' },
                    { label: 'Fats', val: `${summary.nutritionOverview.fatsAvgG}g`, color: '#F59E0B' },
                    { label: 'Sugar', val: `${summary.nutritionOverview.sugarAvgG}g`, color: '#EF4444' },
                    { label: 'Sodium', val: `${summary.nutritionOverview.sodiumAvgMg}mg`, color: '#6366F1' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-emerald-950/75">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span>{row.label}</span>
                      </span>
                      <span className="font-mono font-semibold text-[#0F2417] tabular-nums">
                        {row.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="py-6 text-xs leading-relaxed text-emerald-950/65">
                Average macronutrient metrics across your scanned products will appear here once you analyze your first food label.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-lime-950/10 bg-[#F7FAE6] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#0F2417]">Smart Tip</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#2D421E]">
                  {summary?.smartTip ||
                    'Choose products with lower sodium and added sugar, and always compare nutrition per 100 g.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Sections */}
      <section id="features" className="pt-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2417]">
              Complete Label Intelligence
            </h2>
            <p className="mt-1 text-sm text-emerald-950/70">
              Built with OCR preprocessing, multimodal Gemini analysis, and structured nutrition checks.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURE_CARDS.map(({ title, description, icon: Icon, to }) => (
            <Link
              key={title}
              to={to}
              className="group rounded-2xl border border-emerald-950/10 bg-white p-5 hover:border-[#0B4F24]/35 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF7F0] text-[#0B4F24]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F2417] group-hover:text-[#0B4F24] transition-colors">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-950/70">
                  {description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F24]">
                <span>Open Tool</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0F2417]">How It Works</h2>
          <p className="mt-1 text-sm text-emerald-950/70">
            Four transparent steps from packaged food photo to clear nutrition insight.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="space-y-2 border-t border-emerald-950/10 pt-4">
              <h3 className="font-display text-sm font-bold text-[#0B4F24]">{item.step}</h3>
              <p className="text-xs leading-relaxed text-emerald-950/75">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-emerald-950/10 pt-6 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-emerald-950/60">
        <div>
          <span className="font-display font-bold text-[#0F2417]">FoodLens AI</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>Scan It. Understand It. Choose Smarter.</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/analyze" className="hover:text-[#0B4F24] transition-colors">Analyze Food</Link>
          <Link to="/compare" className="hover:text-[#0B4F24] transition-colors">Compare Products</Link>
          <Link to="/chat" className="hover:text-[#0B4F24] transition-colors">AI Assistant</Link>
          <Link to="/history" className="hover:text-[#0B4F24] transition-colors">History</Link>
          <Link to="/about" className="hover:text-[#0B4F24] transition-colors">About</Link>
        </div>
      </footer>
    </div>
  );
}
