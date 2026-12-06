import type { RiskTier } from '@/lib/risk';

const COLORS: Record<RiskTier, string> = {
  'safe zone': '#2a7a2a',
  'spicy':     '#c07000',
  'risky':     '#d0021b',
  'rip':       '#7a0010',
};

// One solid bar per shop: length shows where it sits between the worst (short)
// and best (full) shop in the prefecture, colour matches its risk pill.
export function RatingBar({ fill, tier }: { fill: number; tier: RiskTier }) {
  const pct = 8 + Math.max(0, Math.min(1, fill)) * 92;
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: COLORS[tier] }} />
    </div>
  );
}
