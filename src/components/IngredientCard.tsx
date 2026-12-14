import { AlertCircle, BookOpen, FlaskConical } from 'lucide-react';
import type { IngredientCategory, IngredientDetail } from '../types/foodlens';

interface IngredientCardProps {
  ingredient: IngredientDetail;
}

const CATEGORY_STYLES: Record<IngredientCategory, string> = {
  'Basic food ingredients': 'bg-[#EDF7F0] text-[#0B4F24] border-[#0B4F24]/15',
  Preservatives: 'bg-amber-50 text-amber-900 border-amber-200',
  'Artificial colours': 'bg-rose-50 text-rose-900 border-rose-200',
  Sweeteners: 'bg-orange-50 text-orange-900 border-orange-200',
  'Flavour enhancers': 'bg-purple-50 text-purple-900 border-purple-200',
  Emulsifiers: 'bg-sky-50 text-sky-900 border-sky-200',
  'Acidity regulators': 'bg-teal-50 text-teal-900 border-teal-200',
  Stabilizers: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  'Other additives': 'bg-slate-100 text-slate-800 border-slate-200',
};

export default function IngredientCard({ ingredient }: IngredientCardProps) {
  const badgeClass =
    CATEGORY_STYLES[ingredient.category] ?? 'bg-slate-100 text-slate-800 border-slate-200';

  return (
    <article className="rounded-2xl border border-emerald-950/10 bg-white p-5 transition-colors hover:border-[#0B4F24]/30">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#0F2417]">
            {ingredient.name}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-emerald-950/60">
            <span className={`inline-block rounded-md border px-2 py-0.5 font-medium ${badgeClass}`}>
              {ingredient.category}
            </span>
            {ingredient.insCode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium text-[#0B4F24]">
                  {ingredient.insCode}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-[#1F3A28] mb-4">
        {ingredient.simpleExplanation}
      </p>

      <div className="space-y-2.5 border-t border-emerald-950/8 pt-3.5 text-xs leading-relaxed">
        <div className="flex items-start gap-2 text-emerald-950/80">
          <FlaskConical className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#0B4F24]" />
          <div>
            <span className="font-semibold text-[#0F2417]">Purpose in food: </span>
            <span>{ingredient.purposeInFood}</span>
          </div>
        </div>

        <div className="flex items-start gap-2 text-emerald-950/80">
          <BookOpen className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#0B4F24]" />
          <div>
            <span className="font-semibold text-[#0F2417]">Evidence-based context: </span>
            <span>{ingredient.evidenceBasedInfo}</span>
          </div>
        </div>

        {ingredient.uncertaintyOrLimitations && (
          <div className="flex items-start gap-2 text-amber-900 bg-amber-50/70 rounded-lg p-2.5">
            <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-700" />
            <div>
              <span className="font-semibold">Label note / uncertainty: </span>
              <span>{ingredient.uncertaintyOrLimitations}</span>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
