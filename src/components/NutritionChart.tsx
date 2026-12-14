import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { NutritionData } from '../types/foodlens';

interface NutritionChartProps {
  nutrition: NutritionData;
}

const MACRO_COLORS = ['#0B4F24', '#22C55E', '#F59E0B', '#EF4444', '#6366F1'];

export default function NutritionChart({ nutrition }: NutritionChartProps) {
  const barData = [
    { name: 'Protein (g)', value: nutrition.proteinG ?? 0, present: nutrition.proteinG !== null },
    { name: 'Carbs (g)', value: nutrition.totalCarbsG ?? 0, present: nutrition.totalCarbsG !== null },
    { name: 'Sugar (g)', value: nutrition.totalSugarG ?? 0, present: nutrition.totalSugarG !== null },
    { name: 'Total Fat (g)', value: nutrition.totalFatG ?? 0, present: nutrition.totalFatG !== null },
    { name: 'Sat. Fat (g)', value: nutrition.saturatedFatG ?? 0, present: nutrition.saturatedFatG !== null },
    { name: 'Fibre (g)', value: nutrition.dietaryFibreG ?? 0, present: nutrition.dietaryFibreG !== null },
  ].filter((d) => d.present);

  const pieData = [
    { name: 'Protein', value: nutrition.proteinG ?? 0 },
    { name: 'Total Carbs', value: nutrition.totalCarbsG ?? 0 },
    { name: 'Total Fat', value: nutrition.totalFatG ?? 0 },
    { name: 'Dietary Fibre', value: nutrition.dietaryFibreG ?? 0 },
  ].filter((d) => d.value > 0);

  if (barData.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 text-center text-sm text-emerald-950/70">
        No numeric macronutrient table was clearly readable on this label image.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 rounded-2xl border border-emerald-950/10 bg-white p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h4 className="font-display text-sm font-bold text-[#0F2417]">
            Macronutrient Distribution (g)
          </h4>
          <span className="text-xs text-emerald-950/60 tabular-nums">
            {nutrition.basisLabel || nutrition.servingSize || 'Per labelled serving'}
          </span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EFE7" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#365340' }}
                axisLine={{ stroke: '#D5E5D9' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#365340' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#D5E5D9',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {barData.map((entry, idx) => (
                  <Cell key={entry.name} fill={MACRO_COLORS[idx % MACRO_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="lg:col-span-2 rounded-2xl border border-emerald-950/10 bg-white p-5 flex flex-col justify-between">
        <div className="mb-2">
          <h4 className="font-display text-sm font-bold text-[#0F2417]">
            Macro Share Breakdown
          </h4>
          <p className="text-xs text-emerald-950/60">
            Proportional weight across reported grams
          </p>
        </div>

        {pieData.length > 0 ? (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {pieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={MACRO_COLORS[idx % MACRO_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} g`, 'Amount']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D5E5D9',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-emerald-950/60">
            Insufficient non-zero macronutrients to plot share.
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 border-t border-emerald-950/8 pt-3 text-xs">
          {pieData.map((item, idx) => (
            <div key={item.name} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-emerald-950/80">
                <span
                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: MACRO_COLORS[idx % MACRO_COLORS.length] }}
                />
                <span>{item.name}</span>
              </span>
              <span className="font-mono font-semibold text-[#0F2417] tabular-nums">
                {item.value}g
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
