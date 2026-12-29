'use client';

import { TwoYearResult, StrategyComparison as StrategyComparisonType, isSameIncome } from '@/lib/yearlyTaxCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CompareBars } from '@/components/ui/CompareBars';
import DetailTable from './YearlySummary';

interface StrategyComparisonProps {
  comparison: StrategyComparisonType;
  strategyNames: string[];
}

/** One sentence in money: which way of taking the bonus is cheaper. strategies[0] is the normal one. */
export function strategyVerdict({ strategies, bestStrategy, maxSavings }: StrategyComparisonType, names: string[]): string | null {
  const [normal, defer] = strategies;
  if (!normal || !defer) return null;
  if (maxSavings > 0) {
    return `${names[bestStrategy]} đỡ ${formatNumber(maxSavings)}\u00a0đ thuế hai năm so với nhận thưởng như thường.`;
  }
  const extra = defer.combinedTax - normal.combinedTax;
  return extra > 0
    ? `Nhận thưởng như thường đỡ ${formatNumber(extra)}\u00a0đ thuế hai năm so với ${names[1].toLowerCase()}.`
    : 'Hai cách nhận thưởng nộp thuế như nhau.';
}

export default function StrategyComparison({ comparison, strategyNames: names }: StrategyComparisonProps) {
  const { strategies, bestStrategy, maxSavings } = comparison;
  if (strategies.length === 0) return null;

  const [base] = strategies;
  const years = [base.first.year, base.second.year];
  // Equal totals would draw equal bars that say nothing: the sentence already covers that
  const differs = strategies.some((s) => s.combinedTax !== base.combinedTax);
  const row = (label: string, get: (s: TwoYearResult) => number, strong?: boolean) => ({
    label,
    strong,
    values: strategies.map((s) => formatNumber(get(s))),
  });

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-primary-700">
        Cách nhận thưởng: thuế cả hai năm {years[0]} + {years[1]}
      </h3>
      {differs && (
        <CompareBars
          caption="Tổng thuế hai năm theo từng cách nhận thưởng"
          better="lower"
          rows={strategies.map((s, i) => ({
            label: names[i],
            note: isSameIncome(s, base) ? undefined : 'khác tổng thu nhập, không so được',
            segments: [{ key: 'tax', value: s.combinedTax }],
            delta: i > 0 && isSameIncome(s, base) ? s.combinedTax - base.combinedTax : undefined,
            emphasis: maxSavings > 0 && i === bestStrategy,
          }))}
        />
      )}
      <DetailTable
        best={maxSavings > 0 ? bestStrategy : undefined}
        columns={names.slice(0, strategies.length)}
        rows={[
          row(`Thuế ${years[0]}`, (s) => s.first.totalTax),
          row(`Thuế ${years[1]}`, (s) => s.second.totalTax),
          row('Tổng thu nhập', (s) => s.combinedGross),
          row('Tổng thuế 2 năm', (s) => s.combinedTax, true),
          row('Tổng thực nhận', (s) => s.combinedNet, true),
        ]}
      />
    </div>
  );
}
