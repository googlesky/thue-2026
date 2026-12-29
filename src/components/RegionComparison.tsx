'use client';

import { memo, useState, useCallback } from 'react';
import {
  formatNumber,
  parseCurrency,
  RegionType,
  SharedTaxState,
  calculateNewTax,
  getRegionalMinimumWages,
  getMaxUnemploymentInsuranceSalary,
  EFFECTIVE_DATES,
  TaxInput,
} from '@/lib/taxCalculator';
import { useToday } from '@/hooks/useToday';
import { CompareTable } from '@/components/OtherTaxes/fields';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';

interface RegionComparisonProps {
  sharedState: SharedTaxState;
  onStateChange: (updates: Partial<SharedTaxState>) => void;
}

const REGIONS: RegionType[] = [1, 2, 3, 4];
// Fixed pair for the figure and the table: they read the same on any day
const DAY_2026 = new Date(2026, 11, 31);
const DAY_2027 = EFFECTIVE_DATES.REGIONAL_MINIMUM_WAGE_2027;
const WAGES_2026 = getRegionalMinimumWages(DAY_2026);
const WAGES_2027 = getRegionalMinimumWages(DAY_2027);
const CAPS_2026 = getMaxUnemploymentInsuranceSalary(DAY_2026);
const CAPS_2027 = getMaxUnemploymentInsuranceSalary(DAY_2027);

// The unit stays on the same line as its number
const dong = (value: number) => `${formatNumber(value)}\u00a0đ`;

/** Thực nhận đổi bao nhiêu từ 01/01/2027 so với ngày `today` (lương tối thiểu vùng, trần BHTN mới) */
export function netChangeFrom2027(input: Omit<TaxInput, 'calculationDate'>, today: Date): number {
  const net = (calculationDate: Date) => calculateNewTax({ ...input, calculationDate }).netIncome;
  return net(EFFECTIVE_DATES.REGIONAL_MINIMUM_WAGE_2027) - net(today);
}

function RegionComparisonComponent({ sharedState, onStateChange }: RegionComparisonProps) {
  const [customGross, setCustomGross] = useState<string>('');
  const [useCustomGross, setUseCustomGross] = useState(false);

  const grossIncome = useCustomGross && customGross !== ''
    ? parseCurrency(customGross)
    : sharedState.grossIncome;

  const handleCustomGrossChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    if (raw === '') {
      setCustomGross('');
      return;
    }
    const num = parseInt(raw, 10) || 0;
    setCustomGross(formatNumber(num));
  }, []);

  const handleCustomGrossBlur = useCallback(() => {
    if (customGross === '') {
      setCustomGross('0');
    }
  }, [customGross]);

  // Take-home follows the rules of today; the static HTML uses the 2027 rules
  const netDate = useToday() ?? DAY_2027;
  const paysBhtn = sharedState.hasInsurance && sharedState.insuranceOptions.bhtn;
  // A declared insurance salary only belongs to the shared GROSS, not to a trial one
  const declaredSalary = useCustomGross ? undefined : sharedState.declaredSalary;

  // Calculate for all 4 regions (engine trung tâm: tắt từng loại bảo hiểm, lương đóng BH khai báo)
  const taxInput = (region: RegionType) => ({
    grossIncome,
    declaredSalary,
    dependents: sharedState.dependents,
    otherDeductions: sharedState.otherDeductions,
    pensionContribution: sharedState.pensionContribution,
    allowances: sharedState.allowances,
    insuranceOptions: sharedState.hasInsurance
      ? sharedState.insuranceOptions
      : { bhxh: false, bhyt: false, bhtn: false },
    region,
  });

  const results = REGIONS.map((region) => ({
    region,
    name: WAGES_2027[region].name,
    ...calculateNewTax({ ...taxInput(region), calculationDate: netDate }),
  }));
  const best = results.reduce((a, b) => (b.netIncome > a.netIncome ? b : a));
  const worst = results.reduce((a, b) => (b.netIncome < a.netIncome ? b : a));
  const gap = Math.round(best.netIncome - worst.netIncome);
  const caps = getMaxUnemploymentInsuranceSalary(netDate);
  const selected = sharedState.region;
  // Four identical columns say nothing: show one when every region pays the same
  const shown = gap === 0 ? results.slice(0, 1) : results;

  const changes = REGIONS.map((region) => Math.round(netChangeFrom2027(taxInput(region), DAY_2026)));

  return (
    <div className="space-y-4 sm:space-y-6">
      {grossIncome <= 0 ? (
        <Verdict>Nhập lương GROSS để so sánh bốn vùng.</Verdict>
      ) : gap === 0 ? (
        <Verdict
          why={paysBhtn
            ? `Lương đóng BHTN chưa vượt trần thấp nhất ${dong(caps[4])} (20 lần lương tối thiểu Vùng IV).`
            : 'Không đóng BHTN nên trần theo vùng không ảnh hưởng.'}
        >
          Lương {dong(grossIncome)}: thực nhận như nhau ở cả 4 vùng, {dong(best.netIncome)}/tháng.
        </Verdict>
      ) : (
        <Verdict why={`Theo trần BHTN năm ${netDate.getFullYear()}. Ngoài BHTN, mức đóng bảo hiểm và cách tính thuế giống nhau ở cả 4 vùng.`}>
          Lương {dong(grossIncome)}: {best.name} thực nhận nhiều hơn {worst.name} {dong(gap)}/tháng ({dong(gap * 12)}/năm),
          vì trần đóng BHTN thấp hơn.
        </Verdict>
      )}

      <div className="card p-4 sm:p-6">
        <h2 className="text-lg font-bold text-primary-700">So sánh lương theo vùng</h2>
        <p className="text-xs text-primary-400 mb-1">
          Thực nhận chỉ khác giữa các vùng khi lương đóng BHTN vượt 20 lần lương tối thiểu vùng.
        </p>
        <p className="text-sm text-primary-500">
          Lương GROSS đang tính: <span className="font-data font-semibold text-primary-700 whitespace-nowrap">{dong(grossIncome)}</span>
          {sharedState.dependents > 0 && ` (${sharedState.dependents} người phụ thuộc)`}
        </p>

        <label className="flex w-fit items-center gap-2 min-h-[44px] cursor-pointer text-sm text-primary-600">
          <input
            type="checkbox"
            className="h-5 w-5 accent-primary-600"
            checked={useCustomGross}
            onChange={(e) => setUseCustomGross(e.target.checked)}
          />
          Thử mức GROSS khác
        </label>
        {useCustomGross && (
          <input
            type="text"
            inputMode="numeric"
            value={customGross}
            onChange={handleCustomGrossChange}
            onBlur={handleCustomGrossBlur}
            placeholder="Nhập mức lương thử"
            aria-label="Mức lương GROSS thử, đồng mỗi tháng"
            className="input-field font-data w-full max-w-xs mb-2"
          />
        )}

        <p className="mt-2 mb-1 text-sm text-primary-500">Vùng của bạn</p>
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 max-w-md" role="group" aria-label="Vùng của bạn">
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              aria-pressed={selected === region}
              onClick={() => onStateChange({ region })}
              className={`min-h-[44px] whitespace-nowrap rounded-lg border px-0.5 text-xs sm:text-sm font-semibold ${
                selected === region
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-line bg-white text-primary-600 hover:border-primary-300'
              }`}
            >
              {WAGES_2027[region].name}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-primary-400">{WAGES_2027[selected].description}</p>
      </div>

      <div className="card p-4 sm:p-6">
        <h3 className="font-semibold text-primary-700 mb-3">Lương tối thiểu vùng từ 01/01/2027, tăng so với năm 2026</h3>
        <CompareBars
          caption="Lương tối thiểu từng vùng từ 01/01/2027 và mức tăng so với năm 2026"
          better="higher"
          rows={REGIONS.map((region) => ({
            label: WAGES_2027[region].name,
            segments: [{ key: 'wage', value: WAGES_2027[region].wage }],
            delta: WAGES_2027[region].wage - WAGES_2026[region].wage,
            emphasis: region === selected,
          }))}
        />
      </div>

      {gap > 0 && (
        <div className="card p-4 sm:p-6">
          <h3 className="font-semibold text-primary-700 mb-3">Trần lương đóng BHTN theo vùng, năm {netDate.getFullYear()}</h3>
          <CompareBars
            caption="Trần lương đóng BHTN từng vùng so với lương của bạn"
            marker={{ value: declaredSalary ?? grossIncome, label: declaredSalary ? 'Lương đóng bảo hiểm' : 'Lương của bạn' }}
            rows={REGIONS.map((region) => ({
              label: WAGES_2027[region].name,
              segments: [{ key: 'cap', value: caps[region] }],
              emphasis: region === best.region,
            }))}
          />
        </div>
      )}

      <div className="card p-4 sm:p-6">
        <h3 className="font-semibold text-primary-700 mb-3">Năm 2026 và từ 01/01/2027</h3>
        <CompareTable
          caption="Lương tối thiểu vùng và trần BHTN, năm 2026 và từ 01/01/2027"
          corner="Vùng"
          columns={['Năm 2026', 'Từ 01/01/2027']}
          rows={REGIONS.flatMap((region, i) => {
            const name = WAGES_2027[region].name;
            const change = changes[i];
            return [
              { label: `${name}: lương tối thiểu`, cells: [formatNumber(WAGES_2026[region].wage), formatNumber(WAGES_2027[region].wage)] },
              { label: `${name}: trần BHTN`, cells: [formatNumber(CAPS_2026[region]), formatNumber(CAPS_2027[region])] },
              ...(change === 0 ? [] : [{
                label: `${name}: thực nhận đổi`,
                cells: ['', (
                  <span key="change" className={`font-semibold ${change > 0 ? 'text-rise' : 'text-seal'}`}>
                    {change > 0 ? '+' : '−'}{formatNumber(Math.abs(change))}
                  </span>
                )],
                strong: true,
              }]),
            ];
          })}
        />
      </div>

      <div className="card p-4 sm:p-6">
        <h3 className="font-semibold text-primary-700 mb-3">
          Chi tiết theo từng vùng
          {gap > 0 && <span className="block sm:hidden text-xs font-normal text-primary-400">Vuốt ngang bảng để xem đủ 4 vùng.</span>}
        </h3>
        <CompareTable
          caption="Bảo hiểm, giảm trừ, thuế và thực nhận theo từng vùng"
          corner="Khoản mục"
          columns={shown.map((r) => (gap === 0 ? 'Cả 4 vùng' : r.name))}
          rows={([
            ['GROSS', () => formatNumber(grossIncome)],
            ['Bảo hiểm (NLĐ đóng)', (r) => `−${formatNumber(r.insuranceDeduction)}`],
            ['Giảm trừ', (r) => `−${formatNumber(r.personalDeduction + r.dependentDeduction)}`],
            ['TN tính thuế', (r) => formatNumber(r.taxableIncome)],
            ['Thuế TNCN', (r) => `−${formatNumber(r.taxAmount)}`],
            ['NET (thực nhận)', (r) => formatNumber(r.netIncome), true],
            ['Thuế suất thực tế', (r) => `${(grossIncome > 0 ? (r.taxAmount / grossIncome) * 100 : 0).toFixed(2).replace('.', ',')}%`],
          ] as [string, (r: (typeof results)[number]) => string, boolean?][]).map(([label, get, strong]) => ({
            label,
            strong,
            cells: shown.map(get),
          }))}
        />
      </div>
    </div>
  );
}

export const RegionComparison = memo(RegionComparisonComponent);
export default RegionComparison;
