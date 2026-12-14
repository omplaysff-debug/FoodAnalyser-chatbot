import { ArrowRight, Clock, ScanLine, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  deleteAnalysisById,
  extractApiError,
  getAnalysisHistory,
} from '../services/api';
import type { FoodAnalysisRecord } from '../types/foodlens';

export default function History() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [items, setItems] = useState<FoodAnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchHistory = async (searchText?: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAnalysisHistory(searchText);
      setItems(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    fetchHistory(q);
  }, [searchParams]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setDeletingId(id);
      await deleteAnalysisById(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2417]">
            Analysis History
          </h1>
          <p className="mt-1 text-sm text-emerald-950/70">
            Revisit saved food label reports, inspect nutrition breakdowns, or remove old scans.
          </p>
        </div>

        <Link
          to="/analyze"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#083D1B] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <ScanLine className="h-4 w-4" />
          <span>New Label Scan</span>
        </Link>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-lg">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-950/45" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by product name, brand, or ingredient..."
            className="w-full rounded-xl border border-emerald-950/15 bg-white py-2.5 pl-10 pr-4 text-sm text-[#0F2417] focus:border-[#0B4F24] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl border border-emerald-950/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors whitespace-nowrap"
        >
          Filter
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-white border border-emerald-950/10 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-emerald-950/10 bg-white p-10 text-center space-y-3">
          <Clock className="h-8 w-8 mx-auto text-[#0B4F24]/50" />
          <h2 className="font-display text-lg font-bold text-[#0F2417]">
            {initialQuery ? 'No matching food reports found' : 'No saved food label reports yet'}
          </h2>
          <p className="text-sm text-emerald-950/65 max-w-md mx-auto">
            {initialQuery
              ? 'Try clearing your search filter or scan a new packaged food label.'
              : 'Every label you scan is automatically stored here for quick reference and side-by-side comparison.'}
          </p>
          <Link
            to="/analyze"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#083D1B] transition-colors"
          >
            <ScanLine className="h-4 w-4" />
            <span>Analyze a Food Label</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const n = item.nutrition_data;
            const allergens = item.allergen_data.explicitAllergens || [];

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-emerald-950/10 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-emerald-950/10 bg-[#F7FAF7]">
                    <img
                      src={item.image_path}
                      alt={item.product_name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-bold text-[#0F2417] truncate">
                      {item.product_name}
                    </h2>
                    <div className="mt-0.5 text-xs text-emerald-950/60 tabular-nums">
                      {item.brand_name ? `${item.brand_name} · ` : ''}
                      {new Date(item.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono text-[#1F3A28] tabular-nums">
                      {n.caloriesKcal !== null && <span>{n.caloriesKcal} kcal</span>}
                      {n.proteinG !== null && <span>Protein {n.proteinG}g</span>}
                      {n.totalSugarG !== null && <span>Sugar {n.totalSugarG}g</span>}
                      {n.sodiumMg !== null && <span>Sodium {n.sodiumMg}mg</span>}
                    </div>

                    {allergens.length > 0 && (
                      <p className="mt-1.5 text-xs font-medium text-red-700">
                        Allergens: {allergens.join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-emerald-950/8 pt-3.5">
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-800 font-medium">Delete report?</span>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg px-2 py-1 text-xs text-emerald-950/70 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}

                  <Link
                    to={`/results/${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#EDF7F0] px-3.5 py-2 text-xs font-semibold text-[#0B4F24] hover:bg-[#DCF2E1] transition-colors whitespace-nowrap"
                  >
                    <span>View Report</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
