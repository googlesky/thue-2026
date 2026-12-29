'use client';

import { memo, useMemo, useCallback, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import {
  formatCurrency,
  formatNumber,
  SharedTaxState,
} from '@/lib/taxCalculator';
import {
  calculateMonthlyPlan,
  PRESET_SCENARIOS,
  MONTH_FULL_LABELS,
  MonthlyEntry,
  MonthlyPlannerResult,
} from '@/lib/monthlyPlannerCalculator';
import { MonthlyPlannerTabState } from '@/lib/snapshotTypes';
import { MAX_MONTHLY_INCOME, parseCurrencyInput } from '@/utils/inputSanitizers';

interface MonthlyPlannerProps {
  sharedState: SharedTaxState;
  onStateChange: (updates: Partial<SharedTaxState>) => void;
  tabState: MonthlyPlannerTabState;
  onTabStateChange: (state: MonthlyPlannerTabState) => void;
}

function displayCurrency(value: number): string {
  if (value === 0) return '0';
  return formatNumber(value);
}

// Custom tooltip for the 12-month chart
function MonthChartTooltip({ active, payload }: {
  active?: boolean;
  payload?: Array<{ payload: { name: string; net: number; tax: number; insurance: number; gross: number; monthIndex: number } }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="bg-white border border-line rounded-xl shadow-xl p-3 max-w-[200px]">
      <p className="font-semibold text-sm text-primary-700 mb-2">{MONTH_FULL_LABELS[d.monthIndex]}</p>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-primary-400">GROSS</span>
          <span className="font-mono tabular-nums font-medium">{formatCurrency(d.gross)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-primary-400">Bảo hiểm</span>
          <span className="font-mono tabular-nums text-primary-500">-{formatCurrency(d.insurance)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-primary-400">Tạm khấu trừ</span>
          <span className="font-mono tabular-nums text-seal">-{formatCurrency(d.tax)}</span>
        </div>
        <div className="pt-1 border-t border-line flex justify-between gap-4">
          <span className="text-primary-400 font-medium">Thực nhận</span>
          <span className="font-mono tabular-nums font-bold text-rise">{formatCurrency(d.net)}</span>
        </div>
      </div>
    </div>
  );
}

function MonthlyPlannerComponent({
  sharedState,
  tabState,
  onTabStateChange,
}: MonthlyPlannerProps) {
  const [expandedMonths, setExpandedMonths] = useState<Set<number>>(new Set());

  const baseSalary = tabState.baseSalary || sharedState.grossIncome;

  // Toggle single month
  const toggleMonth = useCallback((index: number) => {
    setExpandedMonths(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  // Expand/collapse all
  const toggleAllMonths = useCallback(() => {
    setExpandedMonths(prev => {
      if (prev.size === 12) return new Set();
      return new Set(Array.from({ length: 12 }, (_, i) => i));
    });
  }, []);

  // Handle base salary change
  const handleBaseSalaryChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const num = parseCurrencyInput(e.target.value, { max: MAX_MONTHLY_INCOME }).value;
    // Preset thưởng tính theo lương: đổi lương thì tính lại (trừ khi đang tự nhập)
    const preset = PRESET_SCENARIOS.find(p => p.id === tabState.selectedPreset && p.id !== 'custom');
    onTabStateChange({
      ...tabState,
      baseSalary: num,
      ...(preset ? { months: preset.applyToMonths(num || sharedState.grossIncome) } : {}),
    });
  }, [tabState, onTabStateChange, sharedState.grossIncome]);

  const handleBaseSalaryBlur = useCallback(() => {
    if (tabState.baseSalary === 0) {
      onTabStateChange({ ...tabState, baseSalary: sharedState.grossIncome });
    }
  }, [tabState, onTabStateChange, sharedState.grossIncome]);

  // Handle preset selection
  const handlePresetChange = useCallback((presetId: string) => {
    const preset = PRESET_SCENARIOS.find(p => p.id === presetId);
    if (!preset) return;

    const months = preset.applyToMonths(baseSalary);
    onTabStateChange({
      ...tabState,
      selectedPreset: presetId,
      months,
    });
  }, [baseSalary, tabState, onTabStateChange]);

  // Handle individual month change
  const handleMonthFieldChange = useCallback((monthIndex: number, field: keyof MonthlyEntry, value: string) => {
    const num = parseCurrencyInput(value, { max: MAX_MONTHLY_INCOME }).value;

    const newMonths = [...tabState.months];
    newMonths[monthIndex] = { ...newMonths[monthIndex], [field]: num };

    onTabStateChange({
      ...tabState,
      months: newMonths,
      selectedPreset: 'custom',
    });
  }, [tabState, onTabStateChange]);

  // Calculate results
  const result = useMemo<MonthlyPlannerResult>(() => {
    return calculateMonthlyPlan({
      baseSalary,
      months: tabState.months,
      dependents: sharedState.dependents,
      hasInsurance: sharedState.hasInsurance,
      insuranceOptions: sharedState.insuranceOptions,
      declaredSalary: sharedState.declaredSalary,
      region: sharedState.region,
    });
  }, [baseSalary, tabState.months, sharedState.dependents, sharedState.hasInsurance, sharedState.insuranceOptions, sharedState.declaredSalary, sharedState.region]);

  // Chart data
  const chartData = useMemo(() => {
    return result.months.map((m, index) => ({
      name: m.label,
      net: m.net,
      tax: m.tax,
      insurance: m.insurance,
      gross: m.gross,
      monthIndex: index,
    }));
  }, [result.months]);

  // Find max tax month
  const maxTaxMonth = useMemo(() => {
    return result.months.reduce((max, m) => m.tax > max.tax ? m : max);
  }, [result.months]);
  // Nothing stands out when every month pays the same tax
  const hasPeakMonth = result.months.some((m) => m.tax < maxTaxMonth.tax);

  const { summary } = result;
  const allExpanded = expandedMonths.size === 12;

  return (
    <div className="space-y-6">
      {/* Header + Config */}
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 bg-primary-100 rounded-lg">
            <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-primary-700">Kế hoạch thu nhập 12 tháng</h2>
            <p className="text-sm text-primary-400">Kỳ tính thuế {result.year}: tạm khấu trừ từng tháng và thuế sau quyết toán năm</p>
          </div>
        </div>

        {/* Base salary + info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-1">
              Lương cơ bản hàng tháng
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={baseSalary === 0 ? '' : displayCurrency(baseSalary)}
                onChange={handleBaseSalaryChange}
                onBlur={handleBaseSalaryBlur}
                className="w-full px-4 py-2.5 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-primary-400">VND</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-1">
              Thông tin chung
            </label>
            <div className="bg-primary-50 rounded-lg p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-primary-400">Vùng</span>
                <span className="font-medium">Vùng {sharedState.region}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-primary-400">Người phụ thuộc</span>
                <span className="font-medium">{sharedState.dependents} người</span>
              </div>
            </div>
          </div>
        </div>

        {/* Presets */}
        <div>
          <label className="block text-sm font-medium text-primary-600 mb-2">Kịch bản</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_SCENARIOS.map(preset => (
              <button
                key={preset.id}
                onClick={() => handlePresetChange(preset.id)}
                className={`px-3 py-2 text-sm rounded-lg border transition-all ${
                  tabState.selectedPreset === preset.id
                    ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                    : 'bg-white text-primary-500 border-line hover:border-primary-300 hover:bg-primary-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-primary-400 mt-1.5">
            {PRESET_SCENARIOS.find(p => p.id === tabState.selectedPreset)?.description || ''}
          </p>
        </div>
      </div>

      {/* Year Summary - TOP (visible ngay) */}
      <div className="card">
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-primary-50 rounded-lg p-3">
            <div className="text-xs text-primary-600 mb-0.5">Tổng GROSS năm</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-primary-700">
              {formatCurrency(summary.totalGross)}
            </div>
          </div>
          <div className="bg-primary-50 rounded-lg p-3">
            <div className="text-xs text-primary-500 mb-0.5">Tổng bảo hiểm</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-primary-500">
              {formatCurrency(summary.totalInsurance)}
            </div>
          </div>
          <div className="bg-seal/5 rounded-lg p-3">
            <div className="text-xs text-seal mb-0.5">Thuế quyết toán năm</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-seal">
              {formatCurrency(summary.totalTax)}
            </div>
            <div className="text-[10px] text-seal mt-0.5">
              Thuế suất: {summary.effectiveRate.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
            </div>
          </div>
          <div className="bg-rise/5 rounded-lg p-3">
            <div className="text-xs text-rise mb-0.5">Tổng NET năm</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-rise">
              {formatCurrency(summary.totalNet)}
            </div>
            <div className="text-[10px] text-rise mt-0.5">
              Sau quyết toán, TB {formatCurrency(summary.averageMonthlyNet)}/tháng
            </div>
          </div>
        </div>

        {/* Tạm khấu trừ theo tháng vs thuế sau quyết toán năm */}
        {summary.settlementRefund > 1000 && (
          <div className="mt-4 rounded-lg p-3.5 border bg-seal/5 border-seal/20">
            <div className="flex items-start gap-2.5">
              <div className="p-1 rounded-full mt-0.5 flex-shrink-0 bg-primary-600">
                <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-primary-700">
                  Tạm khấu trừ theo tháng cao hơn thuế năm{' '}
                  <span className="font-bold font-mono tabular-nums">{formatCurrency(summary.settlementRefund)}</span>
                </p>
                <p className="text-xs mt-1 text-primary-700">
                  Tổng tạm khấu trừ {formatCurrency(summary.totalWithholding)}. Phần chênh được hoàn hoặc bù trừ khi quyết toán năm;
                  thu nhập biến động giữa các tháng không làm tăng thuế năm.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bar Chart - 12 months */}
      <div className="card">
        <h3 className="font-semibold text-primary-700 mb-4">Biểu đồ 12 tháng</h3>
        <div className="w-full overflow-x-auto -mx-2 px-2">
          <div style={{ minWidth: 500, height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 5, left: 5, bottom: 5 }}
                barCategoryGap="12%"
              >
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#5D7089' }}
                  interval={0}
                  tickLine={false}
                  axisLine={{ stroke: '#E7E5DE' }}
                />
                <YAxis
                  tickFormatter={(v: number) => {
                    if (v >= 1_000_000) {
                      const m = v / 1_000_000;
                      return `${m.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
                    }
                    return formatNumber(v);
                  }}
                  tick={{ fontSize: 10, fill: '#5D7089' }}
                  width={42}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<MonthChartTooltip />}
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                />
                <ReferenceLine
                  y={summary.averageMonthlyNet}
                  stroke="#045C37"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Bar dataKey="insurance" stackId="stack" fill="#93A2B7" isAnimationActive={true} animationDuration={400} />
                <Bar dataKey="tax" stackId="stack" fill="#B42318" isAnimationActive={true} animationDuration={400} />
                <Bar dataKey="net" stackId="stack" fill="#067647" radius={[3, 3, 0, 0]} isAnimationActive={true} animationDuration={400}>
                  {chartData.map((_, index) => {
                    const isMax = result.months[index].month === maxTaxMonth.month && hasPeakMonth;
                    return (
                      <Cell key={index} fill={isMax ? '#045C37' : '#067647'} />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-3 text-xs text-primary-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#93A2B7]" /> Bảo hiểm
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#B42318]" /> Thuế tạm khấu trừ
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#067647]" /> Thực nhận
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-rise" /> NET trung bình {formatCurrency(summary.averageMonthlyNet)}
          </div>
        </div>
      </div>

      {/* Monthly Grid */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-primary-700">Chi tiết từng tháng</h3>
          <button
            onClick={toggleAllMonths}
            className="text-xs text-primary-600 hover:text-primary-700 font-medium"
          >
            {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
          </button>
        </div>
        <p className="text-xs text-primary-400 -mt-2 mb-3">
          Tăng ca đúng quy định Bộ luật Lao động được miễn thuế toàn bộ; thưởng và phụ cấp chịu thuế như tiền lương. Bảo hiểm chỉ tính trên lương.
        </p>
        <div className="space-y-1.5">
          {result.months.map((m, index) => {
            const entry = tabState.months[index] || { bonus: 0, overtime: 0, otherIncome: 0 };
            const hasExtra = entry.bonus > 0 || entry.overtime > 0 || entry.otherIncome > 0;
            const isExpanded = expandedMonths.has(index);
            const isMaxTax = m.month === maxTaxMonth.month && hasPeakMonth;

            return (
              <div key={index} className={`border rounded-lg transition-all ${
                isMaxTax ? 'border-seal/30 bg-seal/5' : 'border-line'
              }`}>
                {/* Summary row */}
                <button
                  onClick={() => toggleMonth(index)}
                  className="w-full flex items-center gap-2 sm:gap-3 px-3 py-2 text-left hover:bg-primary-50/50 rounded-lg"
                >
                  <span className={`text-xs sm:text-sm font-bold w-6 sm:w-8 flex-shrink-0 ${
                    isMaxTax ? 'text-seal' : 'text-primary-400'
                  }`}>
                    {m.label}
                  </span>

                  {/* Progress bar showing composition */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="h-5 sm:h-6 bg-primary-50 rounded overflow-hidden flex">
                          {m.gross > 0 && (
                            <>
                              <div
                                className="h-full bg-primary-300 transition-all"
                                style={{ width: `${(m.insurance / m.gross) * 100}%` }}
                              />
                              <div
                                className="h-full bg-seal transition-all"
                                style={{ width: `${(m.tax / m.gross) * 100}%` }}
                              />
                              <div
                                className="h-full bg-rise transition-all"
                                style={{ width: `${(m.net / m.gross) * 100}%` }}
                              />
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rise flex-shrink-0 min-w-[80px] sm:min-w-[100px] text-right">
                        {formatCurrency(m.net)}
                      </span>
                    </div>
                    {hasExtra && (
                      <div className="text-[10px] text-primary-700 mt-0.5">
                        +{entry.bonus > 0 ? ` Thưởng` : ''}{entry.overtime > 0 ? ` Tăng ca` : ''}{entry.otherIncome > 0 ? ` Phụ cấp` : ''}
                      </div>
                    )}
                  </div>

                  <svg className={`w-3.5 h-3.5 text-primary-400 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-line">
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <div>
                        <label className="block text-xs text-primary-400 mb-1">Thưởng</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={entry.bonus === 0 ? '' : displayCurrency(entry.bonus)}
                          onChange={(e) => handleMonthFieldChange(index, 'bonus', e.target.value)}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 text-sm border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-primary-400 mb-1">Tăng ca</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={entry.overtime === 0 ? '' : displayCurrency(entry.overtime)}
                          onChange={(e) => handleMonthFieldChange(index, 'overtime', e.target.value)}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 text-sm border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-primary-400 mb-1">Phụ cấp</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={entry.otherIncome === 0 ? '' : displayCurrency(entry.otherIncome)}
                          onChange={(e) => handleMonthFieldChange(index, 'otherIncome', e.target.value)}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 text-sm border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                    {/* Detail breakdown */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                      <div className="bg-primary-50 rounded p-2">
                        <div className="text-primary-400">GROSS</div>
                        <div className="font-mono tabular-nums font-medium">{formatCurrency(m.gross)}</div>
                      </div>
                      <div className="bg-primary-50 rounded p-2">
                        <div className="text-primary-400">Bảo hiểm</div>
                        <div className="font-mono tabular-nums text-primary-500">-{formatCurrency(m.insurance)}</div>
                      </div>
                      <div className="bg-seal/5 rounded p-2">
                        <div className="text-seal">Tạm khấu trừ</div>
                        <div className="font-mono tabular-nums text-seal">-{formatCurrency(m.tax)}</div>
                      </div>
                      <div className="bg-rise/5 rounded p-2">
                        <div className="text-rise">Thực nhận</div>
                        <div className="font-mono tabular-nums font-bold text-rise">{formatCurrency(m.net)}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const MonthlyPlanner = memo(MonthlyPlannerComponent);
export default MonthlyPlanner;
