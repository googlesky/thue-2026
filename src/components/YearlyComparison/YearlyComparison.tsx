'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  YearScenario,
  TwoYearResult,
  PresetConfig,
  PRESETS,
  findPreset,
  normalizeFromYear,
  FromYear,
  createUniformMonths,
  calculateTwoYearStrategy,
  compareStrategies,
} from '@/lib/yearlyTaxCalculator';
import { RegionType, SharedTaxState, formatNumber } from '@/lib/taxCalculator';
import { CurrencyInputIssues, MAX_MONTHLY_INCOME, parseCurrencyInput } from '@/utils/inputSanitizers';
import ScenarioPresets, { PresetDescription } from './ScenarioPresets';
import ScenarioColumn from './ScenarioColumn';
import StrategyComparison, { strategyVerdict } from './StrategyComparison';
import DetailTable from './YearlySummary';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';
import { YearlyComparisonTabState } from '@/lib/snapshotTypes';
import Tooltip from '@/components/ui/Tooltip';

interface YearlyComparisonProps {
  sharedState?: SharedTaxState;
  onStateChange?: (state: Partial<SharedTaxState>) => void;
  tabState?: YearlyComparisonTabState;
  onTabStateChange?: (state: YearlyComparisonTabState) => void;
}

const DEFAULT_SALARY = 30_000_000;

export default function YearlyComparison({
  sharedState,
  onStateChange,
  tabState,
  onTabStateChange,
}: YearlyComparisonProps) {
  // Preset hoặc custom
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(
    findPreset(tabState ? tabState.selectedPresetId : 'normal')?.id ?? null
  );

  // Cặp năm so sánh: 2025 → 2026 hoặc 2026 → 2027
  const [fromYear, setFromYear] = useState<FromYear>(normalizeFromYear(tabState?.fromYear));
  const toYear = fromYear + 1;

  // Common params
  const [monthlySalary, setMonthlySalary] = useState(sharedState?.grossIncome || DEFAULT_SALARY);
  const [bonusAmount, setBonusAmount] = useState(
    tabState?.bonusAmount ?? sharedState?.grossIncome ?? DEFAULT_SALARY
  );
  const [dependents, setDependents] = useState(sharedState?.dependents || 0);
  const [hasInsurance, setHasInsurance] = useState(sharedState?.hasInsurance ?? true);
  const [region, setRegion] = useState<RegionType>(sharedState?.region || 1);
  const [inputWarning, setInputWarning] = useState<string | null>(null);

  // Custom scenarios (khi không dùng preset)
  const [customFirst, setCustomFirst] = useState<YearScenario | null>(null);
  const [customSecond, setCustomSecond] = useState<YearScenario | null>(null);

  // Sync from shared state
  useEffect(() => {
    if (sharedState) {
      if (sharedState.grossIncome > 0 && sharedState.grossIncome !== monthlySalary) {
        setMonthlySalary(sharedState.grossIncome);
        setBonusAmount(sharedState.grossIncome);
      }
      setDependents(sharedState.dependents);
      setHasInsurance(sharedState.hasInsurance);
      setRegion(sharedState.region);
    }
  }, [sharedState]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync from tab state
  useEffect(() => {
    if (tabState) {
      setSelectedPresetId(findPreset(tabState.selectedPresetId)?.id ?? null);
      setBonusAmount(tabState.bonusAmount);
      setFromYear(normalizeFromYear(tabState.fromYear));
    }
  }, [tabState]);

  // Initialize custom scenarios when switching to custom mode (đổi cặp năm thì khởi tạo lại)
  useEffect(() => {
    if (selectedPresetId === null && customFirst?.year !== fromYear) {
      const scenario = (year: number): YearScenario => ({
        id: `custom-${year}`,
        name: `${year} (Tùy chỉnh)`,
        year,
        months: createUniformMonths(monthlySalary),
        bonusMonths: [],
        dependents,
        hasInsurance,
        region,
      });
      setCustomFirst(scenario(fromYear));
      setCustomSecond(scenario(fromYear + 1));
    }
  }, [selectedPresetId, customFirst, fromYear, monthlySalary, dependents, hasInsurance, region]);

  // All presets, plus the custom one. Computed during render so the static HTML already has the answer.
  const comparison = useMemo(() => {
    const strategies = PRESETS.map((preset) => {
      const { first, second } = preset.create(monthlySalary, dependents, hasInsurance, region, bonusAmount, fromYear);
      return calculateTwoYearStrategy(first, second);
    });
    if (selectedPresetId === null && customFirst && customSecond) {
      // Update custom scenarios with current common params
      strategies.push(calculateTwoYearStrategy(
        { ...customFirst, dependents, hasInsurance, region },
        { ...customSecond, dependents, hasInsurance, region }
      ));
    }
    return compareStrategies(strategies);
  }, [monthlySalary, bonusAmount, dependents, hasInsurance, region, fromYear, selectedPresetId, customFirst, customSecond]);
  const allStrategies = comparison.strategies;
  const strategyNames = [...PRESETS.map((p) => p.name(fromYear)), 'Tùy chỉnh'];

  // Lưu state của tab; cặp 2025 → 2026 không ghi fromYear để link giữ nguyên như cũ
  const saveTabState = (patch: Partial<YearlyComparisonTabState>) => {
    const { fromYear: from, ...next } = { selectedPresetId, bonusAmount, fromYear, ...patch };
    onTabStateChange?.(from === 2026 ? { ...next, fromYear: from } : next);
  };

  const handleFromYear = (from: FromYear) => {
    setFromYear(from);
    saveTabState({ fromYear: from });
  };

  // Handle preset selection
  const handlePresetSelect = (preset: PresetConfig | null) => {
    const newPresetId = preset?.id ?? null;
    setSelectedPresetId(newPresetId);
    saveTabState({ selectedPresetId: newPresetId });
  };

  const buildWarning = (issues: CurrencyInputIssues, max?: number): string | null => {
    const messages: string[] = [];
    if (issues.negative) {
      messages.push('Không hỗ trợ số âm.');
    }
    if (issues.decimal) {
      messages.push('Không hỗ trợ số thập phân, đã bỏ phần lẻ.');
    }
    if (issues.overflow && max) {
      messages.push(`Giá trị quá lớn, giới hạn tối đa ${formatNumber(max)} VNĐ.`);
    }
    return messages.length ? messages.join(' ') : null;
  };

  const parseCurrencyWithWarning = (raw: string, max: number) => {
    const parsed = parseCurrencyInput(raw, { max });
    setInputWarning(buildWarning(parsed.issues, max));
    return parsed.value;
  };

  // Get current strategy index
  const getCurrentStrategyIndex = () => {
    if (selectedPresetId === null) {
      return allStrategies.length - 1; // Custom is last
    }
    return PRESETS.findIndex(p => p.id === selectedPresetId);
  };

  // Get current two-year result
  const getCurrentResult = (): TwoYearResult | null => {
    const index = getCurrentStrategyIndex();
    return allStrategies[index] || null;
  };

  const currentResult = getCurrentResult();
  const selectedPreset = PRESETS.find(p => p.id === selectedPresetId) || null;

  // Year against year, in money. Totals are only called "same income" when they really are.
  const yearSentence = ({ first, second }: TwoYearResult) => {
    const diff = second.totalTax - first.totalTax;
    const grossGap = second.totalGross - first.totalGross;
    const change = diff === 0
      ? `thuế năm ${second.year} và năm ${first.year} bằng nhau: ${formatNumber(second.totalTax)}\u00a0đ`
      : `thuế năm ${second.year} ${diff < 0 ? 'thấp' : 'cao'} hơn năm ${first.year} ${formatNumber(Math.abs(diff))}\u00a0đ`;
    return Math.abs(grossGap) < 1
      ? `Cùng thu nhập, ${change}.`
      : `${change.charAt(0).toUpperCase()}${change.slice(1)}, ${diff !== 0 && (diff > 0) === (grossGap > 0) ? 'vì' : 'dù'} thu nhập năm ${second.year} ${grossGap > 0 ? 'nhiều' : 'ít'} hơn ${formatNumber(Math.abs(grossGap))}\u00a0đ.`;
  };
  const years = currentResult ? [currentResult.first, currentResult.second] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <h2 className="text-xl font-bold text-primary-700">So sánh thuế theo năm</h2>
        <p className="text-sm text-primary-400 mb-4">
          {fromYear === 2025
            ? 'Thuế sau quyết toán năm 2025 (luật cũ) và 2026 (luật mới)'
            : 'Thuế sau quyết toán năm 2026 và 2027 (cùng biểu thuế)'}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:flex" role="group" aria-label="Cặp năm so sánh">
          {([2025, 2026] as const).map((from) => (
            <button
              key={from}
              type="button"
              aria-pressed={fromYear === from}
              onClick={() => handleFromYear(from)}
              className={`px-1 sm:px-4 py-2 min-h-[44px] rounded-lg border text-sm font-semibold font-data whitespace-nowrap transition-colors ${
                fromYear === from
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-line bg-white text-primary-600 hover:border-primary-300'
              }`}
            >
              {from} → {from + 1}
            </button>
          ))}
        </div>
        {fromYear === 2026 && (
          <p className="text-sm text-primary-500 mt-3">
            Hai năm cùng biểu thuế và giảm trừ, nên chênh lệch chỉ do bảo hiểm và do thưởng dồn vào một năm.
          </p>
        )}
      </div>

      {currentResult && (
        <Verdict why={strategyVerdict(comparison, strategyNames)}>
          {yearSentence(currentResult)}
        </Verdict>
      )}

      {inputWarning && (
        <div className="text-xs text-primary-700 bg-seal/5 border border-seal/20 rounded-lg px-3 py-2">
          {inputWarning}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:items-start">
        {/* Inputs */}
        <div className="card min-w-0 space-y-4 lg:col-span-4">
          <h3 className="font-bold text-primary-700">Thông số chung</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          {/* Monthly Salary */}
          <div>
            <label className="flex items-center gap-1 text-sm text-primary-500 mb-1">
              Lương tháng (GROSS)
              <Tooltip content="Thu nhập gộp hàng tháng trước khi trừ BHXH và thuế">
                <span className="text-primary-400 hover:text-primary-700 cursor-help">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </Tooltip>
            </label>
            <input
              type="text"
              value={monthlySalary > 0 ? formatNumber(monthlySalary) : ''}
              onChange={(e) => {
                const value = parseCurrencyWithWarning(e.target.value, MAX_MONTHLY_INCOME);
                setMonthlySalary(value);
                if (bonusAmount === monthlySalary || bonusAmount === 0) {
                  setBonusAmount(value);
                }
                onStateChange?.({ grossIncome: value });
              }}
              placeholder="30.000.000"
              className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Bonus Amount */}
          <div>
            <label className="flex items-center gap-1 text-sm text-primary-500 mb-1">
              Thưởng T13
              <Tooltip content="Tiền thưởng tháng 13 hoặc Tết (thường bằng 1 tháng lương)">
                <span className="text-primary-400 hover:text-primary-700 cursor-help">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </Tooltip>
            </label>
            <input
              type="text"
              value={bonusAmount > 0 ? formatNumber(bonusAmount) : ''}
              onChange={(e) => {
                const value = parseCurrencyWithWarning(e.target.value, MAX_MONTHLY_INCOME);
                setBonusAmount(value);
                saveTabState({ bonusAmount: value });
              }}
              placeholder="= Lương tháng"
              className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Dependents */}
          <div>
            <label className="flex items-center gap-1 text-sm text-primary-500 mb-1">
              Người phụ thuộc
              <Tooltip content="Số người được đăng ký giảm trừ gia cảnh (con nhỏ, cha mẹ...)">
                <span className="text-primary-400 hover:text-primary-700 cursor-help">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </Tooltip>
            </label>
            <select
              value={dependents}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                setDependents(value);
                onStateChange?.({ dependents: value });
              }}
              className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              {Array.from({ length: Math.max(11, dependents + 1) }, (_, n) => n).map(n => (
                <option key={n} value={n}>{n} người</option>
              ))}
            </select>
          </div>

          {/* Insurance */}
          <div>
            <label className="flex items-center gap-1 text-sm text-primary-500 mb-1">
              Bảo hiểm
              <Tooltip content="BHXH, BHYT, BHTN bắt buộc 10,5% trên tiền lương (không tính trên thưởng)">
                <span className="text-primary-400 hover:text-primary-700 cursor-help">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </Tooltip>
            </label>
            <label className="flex items-center gap-2 cursor-pointer min-h-[44px] py-2">
              <input
                type="checkbox"
                checked={hasInsurance}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setHasInsurance(checked);
                  // Tab chính tính BH theo insuranceOptions -> cập nhật cả hai cho đồng bộ
                  onStateChange?.({ hasInsurance: checked, insuranceOptions: { bhxh: checked, bhyt: checked, bhtn: checked } });
                }}
                className="w-4 h-4 text-primary-600 border-line rounded focus:ring-primary-500"
              />
              <span className="text-sm text-primary-600">Đóng BHXH (10,5%)</span>
            </label>
          </div>
        </div>

          <div className="border-t border-line pt-4">
            <h3 className="font-bold text-primary-700 mb-3">Chọn kịch bản</h3>
            <ScenarioPresets selectedPreset={selectedPresetId} onSelect={handlePresetSelect} from={fromYear} />
            <div className="mt-3">
              <PresetDescription preset={selectedPreset} from={fromYear} />
            </div>
          </div>
        </div>

        {/* Month by month editors (custom mode only) */}
        {selectedPresetId === null && customFirst && customSecond && (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 lg:col-span-8">
            {([
              [customFirst, setCustomFirst],
              [customSecond, setCustomSecond],
            ] as const).map(([scenario, setScenario]) => (
              <ScenarioColumn key={scenario.year} scenario={scenario} onChange={setScenario} showDetails />
            ))}
          </div>
        )}

        {/* Figure, then numbers */}
        <div className={`min-w-0 space-y-6 ${selectedPresetId === null ? 'lg:col-span-12' : 'lg:col-span-8'}`}>
          {currentResult && (
            <div className="card min-w-0 space-y-6">
              <div>
                <p className="text-sm text-primary-500 mb-3">Cả thanh là thu nhập cả năm, số bên phải là thuế.</p>
                <CompareBars
                  caption="Thu nhập từng năm, chia thành thực nhận, bảo hiểm và thuế"
                  better="lower"
                  legend={[
                    { key: 'net', label: 'Thực nhận' },
                    { key: 'insurance', label: 'Bảo hiểm' },
                    { key: 'tax', label: 'Thuế' },
                  ]}
                  rows={years.map((y, i) => ({
                    label: `Năm ${y.year}`,
                    note: 'thuế cả năm',
                    segments: [
                      { key: 'net', value: Math.max(0, y.totalNet) },
                      { key: 'insurance', value: y.totalInsurance },
                      { key: 'tax', value: y.totalTax },
                    ],
                    value: y.totalTax,
                    delta: i === 0 ? undefined : y.totalTax - years[0].totalTax,
                    emphasis: i === 1,
                  }))}
                />
              </div>
              <DetailTable
                columns={years.map((y) => (
                  <span key={y.year}>
                    {y.year}
                    <span className="block text-xs font-normal text-primary-400">{y.year === 2025 ? 'luật cũ, 7 bậc' : 'luật mới, 5 bậc'}</span>
                  </span>
                ))}
                rows={([
                  ['Tổng thu nhập', (y) => formatNumber(y.totalGross)],
                  ['Bảo hiểm', (y) => formatNumber(-y.totalInsurance || 0)],
                  ['Thu nhập tính thuế', (y) => formatNumber(y.taxableIncome)],
                  ['Thuế TNCN (quyết toán)', (y) => formatNumber(-y.totalTax || 0), true],
                  ['Thực nhận', (y) => formatNumber(y.totalNet), true],
                  ['Thuế suất thực tế', (y) => `${y.effectiveRate.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`],
                ] as [string, (y: TwoYearResult['first']) => string, boolean?][]).map(([label, get, strong]) => ({
                  label,
                  strong,
                  values: years.map(get),
                }))}
              />
            </div>
          )}

          {allStrategies.length > 1 && (
            <div className="card min-w-0">
              <StrategyComparison comparison={comparison} strategyNames={strategyNames} />
            </div>
          )}
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-seal/5 border border-seal/20 rounded-[10px] p-4 text-sm text-primary-700">
        <div className="font-medium mb-1">Lưu ý</div>
        <ul className="list-disc list-inside space-y-1 text-primary-500">
          <li><strong>Kỳ tính thuế {fromYear === 2025 ? '2026' : '2026 và 2027'}:</strong> áp dụng luật mới cho cả năm (5 bậc, giảm trừ 15,5tr/6,2tr) theo Luật 109/2025/QH15, NĐ 253/2026/NĐ-CP.</li>
          <li>Thuế tiền lương tính theo năm và quyết toán: thưởng cộng vào thu nhập của năm nhận, nhận vào tháng nào trong cùng năm cũng không đổi thuế năm (chỉ đổi số tạm khấu trừ).</li>
          <li>Bảo hiểm bắt buộc chỉ tính trên tiền lương, không tính trên thưởng.</li>
          <li>Các kịch bản so sánh trên cùng tổng thu nhập 2 năm; năm {toYear === 2026 ? '2026 là số ước tính đến hết năm' : '2027 là số dự tính theo quy định đã ban hành'}.</li>
        </ul>
      </div>
    </div>
  );
}
