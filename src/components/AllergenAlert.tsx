import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { AllergenData } from '../types/foodlens';

interface AllergenAlertProps {
  allergenData: AllergenData;
}

export default function AllergenAlert({ allergenData }: AllergenAlertProps) {
  const hasExplicit = allergenData.explicitAllergens.length > 0;
  const hasCross = allergenData.crossContaminationWarnings.length > 0;

  if (!hasExplicit && !hasCross) {
    return (
      <div className="rounded-2xl border border-emerald-950/10 bg-[#EFF8F1] p-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B4F24] mt-0.5" />
          <div>
            <h3 className="font-display text-base font-bold text-[#0F2417]">
              No Major Allergens Explicitly Identified
            </h3>
            <p className="mt-1 text-sm text-[#1F3A28]/85 leading-relaxed">
              {allergenData.allergenNotes ||
                'No recognized major allergens (milk, peanuts, soy, wheat, gluten, tree nuts, eggs) were detected in the extracted text. Always verify the physical package before consumption if you have severe allergies.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-[#FFFBF5] p-5 space-y-4">
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
        <div>
          <h3 className="font-display text-base font-bold text-[#0F2417]">
            Allergen &amp; Cross-Contamination Screening
          </h3>
          <p className="mt-1 text-sm text-amber-950/80">
            {allergenData.allergenNotes}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-red-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-800 mb-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Explicitly Listed Allergens</span>
          </div>
          {hasExplicit ? (
            <ul className="space-y-1.5 text-sm text-[#0F2417]">
              {allergenData.explicitAllergens.map((item) => (
                <li key={item} className="flex items-center gap-2 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-600">None explicitly listed in the ingredient list.</p>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 mb-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Possible Cross-Contamination / Trace Warnings</span>
          </div>
          {hasCross ? (
            <ul className="space-y-1.5 text-sm text-[#0F2417]">
              {allergenData.crossContaminationWarnings.map((item) => (
                <li key={item} className="flex items-center gap-2 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-600">No &ldquo;may contain&rdquo; or shared-facility statement detected.</p>
          )}
        </div>
      </div>
    </div>
  );
}
