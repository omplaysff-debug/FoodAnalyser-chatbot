import { CheckCircle2, Database, Eye, FileSearch, Scale, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function About() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2417]">
          About FoodLens AI
        </h1>
        <p className="text-base leading-relaxed text-[#1F3A28]">
          FoodLens AI (&ldquo;Scan It. Understand It. Choose Smarter.&rdquo;) helps consumers interpret packaged food ingredient lists, Indian INS additive numbers, nutrition panels, and allergen statements using image preprocessing, OCR, and multimodal AI.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#0B4F24]">
            <Eye className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[#0F2417]">
              OCR + Multimodal Label Reading
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-emerald-950/75">
            Uploaded labels undergo grayscale contrast normalization and sharpening before Tesseract OCR extraction. Users can edit any misread text prior to Gemini multimodal verification.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#0B4F24]">
            <FileSearch className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[#0F2417]">
              Fact vs. Explanation Separation
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-emerald-950/75">
            Printed facts (ingredients, serving sizes, nutrients) are strictly separated from AI-generated explanations. Unreadable or unprinted nutrients are flagged as missing rather than fabricated.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#0B4F24]">
            <Scale className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[#0F2417]">
              Normalized 100g / 100ml Comparison
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-emerald-950/75">
            Because packaged foods list widely varying serving sizes, FoodLens AI normalizes values to 100 g or 100 ml whenever numeric weights are present and highlights your personal preference trade-offs.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#0B4F24]">
            <Database className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[#0F2417]">
              Persistent History &amp; Assistant
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-emerald-950/75">
            Every analyzed food label, side-by-side comparison, and assistant conversation is saved in a structured SQLite database for instant revisit and filtering.
          </p>
        </div>
      </div>

      <section className="rounded-3xl border border-emerald-950/10 bg-[#EFF8F1] p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#0B4F24]">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="font-display text-base font-bold text-[#0F2417]">
            Evidence-Based &amp; Responsible Design Principles
          </h2>
        </div>
        <ul className="space-y-2 text-sm text-[#1F3A28]">
          {[
            'Avoids sensational claims such as calling common approved additives "toxic" or foods "dangerous".',
            'Distinguishes explicitly listed allergens from "may contain" / cross-contamination facility notices.',
            'Never invents unverified commercial brand recommendations in "Find a Better Match"—provides concrete label criteria instead.',
            'Educational tool only; does not diagnose medical conditions or replace advice from a physician or registered dietitian.',
          ].map((point) => (
            <li key={point} className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] mt-0.5" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2">
          <Link
            to="/analyze"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#083D1B] transition-colors"
          >
            <span>Start Analyzing a Food Label</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
