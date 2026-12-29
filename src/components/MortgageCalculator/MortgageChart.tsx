'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { YearlyAmortization } from '@/lib/mortgageCalculator';
import { formatNumber } from '@/lib/taxCalculator';

interface MortgageChartProps {
  data: YearlyAmortization[];
  /** Tháng cuối của giai đoạn ưu đãi (gồm ân hạn); 0 nếu không có giai đoạn thả nổi */
  preferentialEndMonth: number;
}

function formatMillions(value: number): string {
  return `${formatNumber(value / 1_000_000)}tr`;
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload: YearlyAmortization;
    dataKey: string;
    value: number;
    color: string;
  }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="bg-white border border-line rounded-xl shadow-xl p-3 max-w-[220px]">
      <p className="font-semibold text-sm text-primary-700 mb-2">Năm {d.year}</p>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-primary-600">Gốc trả</span>
          <span className="font-mono tabular-nums font-medium">{formatNumber(Math.round(d.totalPrincipal))}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-seal">Lãi trả</span>
          <span className="font-mono tabular-nums font-medium">{formatNumber(Math.round(d.totalInterest))}</span>
        </div>
        <div className="pt-1 border-t border-line flex justify-between gap-4">
          <span className="text-primary-500 font-medium">Tổng trả</span>
          <span className="font-mono tabular-nums font-bold">{formatNumber(Math.round(d.totalPayment))}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-primary-400">Dư nợ</span>
          <span className="font-mono tabular-nums text-primary-400">{formatNumber(Math.round(d.endingBalance))}</span>
        </div>
      </div>
    </div>
  );
}

export function MortgageAmortizationChart({ data, preferentialEndMonth }: MortgageChartProps) {
  // Hết ưu đãi đúng cuối năm → vạch ở ranh giới năm; giữa năm → vạch giữa cột năm đó
  const preferentialYear = Math.ceil(preferentialEndMonth / 12);
  const linePosition = preferentialEndMonth % 12 === 0 ? 'end' : 'middle';

  return (
    <div className="w-full overflow-x-auto">
      <div style={{ minWidth: Math.max(400, data.length * 40) }}>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5DE" />
            <XAxis
              dataKey="year"
              tickFormatter={(v) => `${v}`}
              tick={{ fontSize: 11, fill: '#5D7089' }}
              axisLine={{ stroke: '#E7E5DE' }}
            />
            <YAxis
              tickFormatter={formatMillions}
              tick={{ fontSize: 11, fill: '#5D7089' }}
              axisLine={{ stroke: '#E7E5DE' }}
              width={50}
            />
            <Tooltip content={<ChartTooltip />} />
            <Legend
              formatter={(value) => (
                <span className="text-xs text-primary-500">{value}</span>
              )}
            />
            {preferentialEndMonth > 0 && preferentialYear <= data.length && (
              <ReferenceLine
                x={preferentialYear}
                position={linePosition}
                stroke="#5D7089"
                strokeDasharray="5 5"
                label={{
                  value: 'Hết ưu đãi',
                  position: 'top',
                  fill: '#5D7089',
                  fontSize: 11,
                }}
              />
            )}
            <Bar
              dataKey="totalPrincipal"
              name="Gốc"
              stackId="a"
              fill="#223349"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey="totalInterest"
              name="Lãi"
              stackId="a"
              fill="#B42318"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
