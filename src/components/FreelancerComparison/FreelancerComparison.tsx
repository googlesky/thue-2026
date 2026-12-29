'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  SharedTaxState,
  RegionType,
  getRegionalMinimumWages,
  getEmployerInsuranceRates,
  formatNumber,
  calculateNewTax,
  getCasualWithholdingThreshold,
  CASUAL_INCOME_NO_SETTLEMENT_LIMIT,
  DEFAULT_INSURANCE_OPTIONS,
} from '@/lib/taxCalculator';
import { CurrencyInputIssues, MAX_MONTHLY_INCOME, parseCurrencyInput } from '@/utils/inputSanitizers';
import { FreelancerTabState, DEFAULT_FREELANCER_STATE } from '@/lib/snapshotTypes';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';
import DetailTable from '@/components/YearlyComparison/YearlySummary';
import { IncomeFrequency, calculateFreelancerTax, getSelfHealthInsuranceAnnual } from '@/lib/freelancerCalculator';

interface FreelancerComparisonProps {
  sharedState?: SharedTaxState;
  onStateChange?: (updates: Partial<SharedTaxState>) => void;
  tabState?: FreelancerTabState;
  onTabStateChange?: (state: FreelancerTabState) => void;
}

// Link/snapshot cũ có thể còn 'project' (trước đây được tính như theo tháng)
const toFrequency = (f?: IncomeFrequency): IncomeFrequency => (f === 'annual' ? 'annual' : 'monthly');

const NO_INSURANCE = { bhxh: false, bhyt: false, bhtn: false };

const formatPct = (value: number) =>
  `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

export default function FreelancerComparison({
  sharedState,
  onStateChange,
  tabState,
  onTabStateChange,
}: FreelancerComparisonProps) {
  // Get date-aware regional minimum wages
  const regionalMinimumWages = useMemo(() => getRegionalMinimumWages(new Date()), []);

  const [grossIncome, setGrossIncome] = useState(sharedState?.grossIncome || 30_000_000);
  const [frequency, setFrequency] = useState<IncomeFrequency>(toFrequency(tabState?.frequency));
  const [dependents, setDependents] = useState(sharedState?.dependents ?? 0);
  const [hasInsurance, setHasInsurance] = useState(sharedState?.hasInsurance ?? true);
  const [region, setRegion] = useState<RegionType>(sharedState?.region ?? 1);
  const [inputWarning, setInputWarning] = useState<string | null>(null);

  // Sync from shared state
  useEffect(() => {
    if (sharedState) {
      if (sharedState.grossIncome > 0) setGrossIncome(sharedState.grossIncome);
      setDependents(sharedState.dependents);
      setHasInsurance(sharedState.hasInsurance);
      setRegion(sharedState.region);
    }
  }, [sharedState?.grossIncome, sharedState?.dependents, sharedState?.hasInsurance, sharedState?.region]);

  // Sync from tab state
  useEffect(() => {
    if (tabState) setFrequency(toFrequency(tabState.frequency));
  }, [tabState]);

  // ===========================================
  // CALCULATIONS
  // ===========================================
  const monthlyGross = frequency === 'annual' ? grossIncome / 12 : grossIncome;
  const annualGross = frequency === 'annual' ? grossIncome : grossIncome * 12;

  // Freelancer: tạm khấu trừ 10% khi nhận (giả định nhận hằng tháng), quyết toán lũy tiến cả năm
  const freelancerTax = calculateFreelancerTax(annualGross, dependents);
  const freelancerMonthlyTax = freelancerTax.finalTax / 12;
  const freelancerNet = monthlyGross - freelancerMonthlyTax;

  // Engine tính BH theo insuranceOptions: dùng lựa chọn chi tiết của tab chính (nếu có)
  const insuranceOptions = hasInsurance ? (sharedState?.insuranceOptions ?? DEFAULT_INSURANCE_OPTIONS) : NO_INSURANCE;
  const employeeTaxResult = calculateNewTax({
    grossIncome: monthlyGross,
    dependents,
    insuranceOptions,
    region,
  });
  const employeeInsurance = employeeTaxResult.insuranceDeduction;

  const netDifference = freelancerNet - employeeTaxResult.netIncome;

  // ===========================================
  // HANDLERS
  // ===========================================
  const buildWarning = (issues: CurrencyInputIssues, max?: number): string | null => {
    const messages: string[] = [];
    if (issues.negative) messages.push('Không hỗ trợ số âm.');
    if (issues.decimal) messages.push('Không hỗ trợ số thập phân, đã bỏ phần lẻ.');
    if (issues.overflow && max) messages.push(`Giá trị quá lớn, giới hạn tối đa ${formatNumber(max)} VNĐ.`);
    return messages.length ? messages.join(' ') : null;
  };

  const handleGrossChange = (value: string) => {
    const parsed = parseCurrencyInput(value, { max: MAX_MONTHLY_INCOME });
    setInputWarning(buildWarning(parsed.issues, MAX_MONTHLY_INCOME));
    setGrossIncome(parsed.value);
    onStateChange?.({ grossIncome: parsed.value });
  };

  const handleDependentsChange = (value: number) => {
    setDependents(value);
    onStateChange?.({ dependents: value });
  };

  const handleInsuranceChange = (checked: boolean) => {
    setHasInsurance(checked);
    // Engine tính BH theo insuranceOptions (ưu tiên hơn hasInsurance): đồng bộ cả hai cho các tab dùng chung
    onStateChange?.({
      hasInsurance: checked,
      insuranceOptions: checked ? DEFAULT_INSURANCE_OPTIONS : NO_INSURANCE,
    });
  };

  const handleRegionChange = (value: RegionType) => {
    setRegion(value);
    onStateChange?.({ region: value });
  };

  const handleFrequencyChange = (value: IncomeFrequency) => {
    setFrequency(value);
    onTabStateChange?.({ ...DEFAULT_FREELANCER_STATE, ...tabState, mode: 'simple', frequency: value, useNewLaw: true });
  };

  // ===========================================
  // RENDER
  // ===========================================
  const monthlyDiff = Math.round(Math.abs(netDifference));
  const annualDiff = Math.round(Math.abs(netDifference) * 12);
  const [winner, loser] = netDifference > 0 ? ['Freelancer', 'nhân viên'] : ['Nhân viên', 'freelancer'];

  return (
    <div className="card">
      <h3 className="text-xl font-bold text-primary-700 mb-4">Freelancer hay nhân viên chính thức</h3>

      {monthlyGross > 0 ? (
        <Verdict
          why={`Freelancer tự lo bảo hiểm (số này chưa trừ BHYT tự mua, khoảng ${formatNumber(getSelfHealthInsuranceAnnual())} đ/năm); nhân viên có BHXH, BHTN do công ty cùng đóng.`}
        >
          {monthlyDiff === 0
            ? `Freelancer và nhân viên thực nhận bằng nhau: ${formatNumber(Math.round(freelancerNet))} đ/tháng.`
            : `${winner} thực nhận nhiều hơn ${loser} ${formatNumber(monthlyDiff)}\u00a0đ/tháng (${formatNumber(annualDiff)}\u00a0đ/năm).`}
        </Verdict>
      ) : (
        <Verdict>Nhập thu nhập GROSS để so sánh.</Verdict>
      )}

      {inputWarning && (
        <div className="mt-4 text-xs text-primary-700 bg-seal/5 border border-seal/20 rounded-lg px-3 py-2">
          {inputWarning}
        </div>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-4 lg:col-span-4">
      {/* Input Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        <div>
          <label className="block text-sm font-medium text-primary-500 mb-1">Thu nhập GROSS</label>
          <input
            type="text"
            inputMode="numeric"
            value={grossIncome > 0 ? formatNumber(grossIncome) : ''}
            onChange={(e) => handleGrossChange(e.target.value)}
            className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-primary-500 mb-1">Loại thu nhập</label>
          <select
            value={frequency}
            onChange={(e) => handleFrequencyChange(e.target.value as IncomeFrequency)}
            className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500"
          >
            <option value="monthly">Hàng tháng</option>
            <option value="annual">Hàng năm</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-primary-500 mb-1">Người phụ thuộc</label>
          <select
            value={dependents}
            onChange={(e) => handleDependentsChange(Number(e.target.value))}
            className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500"
          >
            {[0, 1, 2, 3, 4, 5].map(n => (
              <option key={n} value={n}>{n} người</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-primary-500 mb-1">Vùng lương</label>
          <select
            value={region}
            onChange={(e) => handleRegionChange(Number(e.target.value) as RegionType)}
            className="font-data w-full min-w-0 min-h-[44px] px-3 py-2 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500"
          >
            {([1, 2, 3, 4] as RegionType[]).map(r => (
              <option key={r} value={r}>{regionalMinimumWages[r].name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Options Row */}
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={hasInsurance}
            onChange={(e) => handleInsuranceChange(e.target.checked)}
            className="w-4 h-4 text-primary-600 rounded"
          />
          <span className="text-sm text-primary-600">NV có đóng BHXH (10,5%)</span>
        </label>
      </div>
          <p className="text-sm text-primary-500 bg-primary-50 border border-primary-200 rounded-lg px-3 py-2">
            Thu nhập từ YouTube, TikTok và các nền tảng số là thu nhập kinh doanh (Luật 109/2025/QH15 Điều 3.1.d), không tính như tiền công: xem tab{' '}
            <a href="#content-creator" className="font-medium text-primary-700 underline">Content Creator</a>.
          </p>
        </div>

        <div className="min-w-0 lg:col-span-8">
          {monthlyGross > 0 && (
            <ComparisonResults
              monthlyGross={monthlyGross}
              freelancer={{
                tax: freelancerMonthlyTax,
                net: freelancerNet,
                effectiveRate: annualGross > 0 ? (freelancerTax.finalTax / annualGross) * 100 : 0,
                withheldMonthly: freelancerTax.withheld / 12,
                settlement: freelancerTax.settlement,
              }}
              employee={{
                tax: employeeTaxResult.taxAmount,
                net: employeeTaxResult.netIncome,
                insurance: employeeInsurance,
                effectiveRate: (employeeTaxResult.taxAmount / monthlyGross) * 100,
              }}
              netDifference={netDifference}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ===========================================
// COMPARISON RESULTS COMPONENT
// ===========================================
interface ComparisonResultsProps {
  monthlyGross: number;
  freelancer: { tax: number; net: number; effectiveRate: number; withheldMonthly: number; settlement: number };
  employee: { tax: number; net: number; insurance: number; effectiveRate: number };
  netDifference: number;
}

function ComparisonResults({
  monthlyGross,
  freelancer,
  employee,
  netDifference,
}: ComparisonResultsProps) {
  const employerRates = getEmployerInsuranceRates(new Date());
  const employerRatePct = formatPct(
    (employerRates.socialInsurance + employerRates.healthInsurance + employerRates.unemploymentInsurance) * 100
  );
  const money = (value: number) => formatNumber(Math.round(value) || 0); // no "-0"
  const bar = (label: string, net: number, insurance: number, tax: number, delta?: number) => ({
    label,
    note: 'thực nhận/tháng',
    segments: [
      { key: 'net', value: Math.max(0, Math.round(net)) },
      { key: 'insurance', value: Math.round(insurance) },
      { key: 'tax', value: Math.round(tax) },
    ],
    value: Math.round(net),
    delta,
    emphasis: netDifference > 0 ? label === 'Freelancer' : label !== 'Freelancer',
  });

  return (
    <div className="space-y-6">
      <CompareBars
        caption="Cùng một mức thu nhập tháng: thực nhận, bảo hiểm và thuế"
        better="higher"
        legend={[
          { key: 'net', label: 'Thực nhận' },
          { key: 'insurance', label: 'Bảo hiểm' },
          { key: 'tax', label: 'Thuế' },
        ]}
        rows={[
          bar('Nhân viên chính thức', employee.net, employee.insurance, employee.tax),
          bar('Freelancer', freelancer.net, 0, freelancer.tax, Math.round(netDifference)),
        ]}
      />

      <DetailTable
        best={netDifference > 0 ? 1 : 0}
        columns={['Nhân viên', 'Freelancer']}
        rows={[
          { label: 'Thu nhập GROSS', values: [money(monthlyGross), money(monthlyGross)] },
          { label: 'Bảo hiểm bắt buộc', values: [money(-employee.insurance), money(0)] },
          { label: 'Thuế TNCN/tháng', values: [money(-employee.tax), money(-freelancer.tax)] },
          { label: 'Thực nhận/tháng', strong: true, values: [money(employee.net), money(freelancer.net)] },
          { label: 'Thực nhận/năm', strong: true, values: [money(employee.net * 12), money(freelancer.net * 12)] },
          { label: 'Thuế suất thực tế', values: [formatPct(employee.effectiveRate), formatPct(freelancer.effectiveRate)] },
          { label: 'Tạm khấu trừ 10% khi nhận', values: ['–', money(freelancer.withheldMonthly)] },
          {
            label: freelancer.settlement >= 0 ? 'Quyết toán cuối năm: nộp thêm' : 'Quyết toán cuối năm: được hoàn',
            values: ['–', money(Math.abs(freelancer.settlement))],
          },
        ]}
      />

      <div className="bg-seal/5 border border-seal/20 rounded-[10px] p-4 text-sm text-primary-700">
        <div className="font-medium mb-1">Lưu ý quan trọng</div>
        <ul className="list-disc list-inside space-y-1 text-primary-500">
          <li><strong>Freelancer phải tự mua BHYT</strong> (~{formatNumber(getSelfHealthInsuranceAnnual())} đ/năm theo hộ gia đình)</li>
          <li><strong>NV được DN đóng thêm {employerRatePct} BH</strong> (lương hưu, thai sản)</li>
          <li><strong>So sánh này chỉ tính tiền mặt</strong>, chưa tính giá trị dài hạn</li>
        </ul>
      </div>
      {/* Info Box */}
      <div className="bg-primary-50 border border-primary-200 rounded-[10px] p-4">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="text-sm text-primary-500">
            <div className="font-medium mb-1">Về thuế suất</div>
            <ul className="list-disc list-inside space-y-1 text-primary-400">
              <li>
                Freelancer (không đăng ký kinh doanh): thù lao là tiền công; tổ chức chi trả tạm khấu trừ 10% khoản từ{' '}
                {formatNumber(getCasualWithholdingThreshold())} VND/lần, cuối năm quyết toán theo biểu lũy tiến 5 bậc, được giảm trừ gia cảnh,
                không được trừ chi phí (NĐ 253/2026/NĐ-CP Điều 8.2.c, 50.2). Giả định nhận thù lao hằng tháng.
              </li>
              <li>
                Có lương chính và thu nhập vãng lai bình quân không quá {formatNumber(CASUAL_INCOME_NO_SETTLEMENT_LIMIT)} VND/tháng đã khấu trừ 10%:
                không phải quyết toán phần thu nhập này.
              </li>
              <li>Nhân viên: Thuế lũy tiến 5–35%, được giảm trừ gia cảnh và bảo hiểm bắt buộc</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
