'use client';

import { useState, useEffect } from 'react';
import {
  SharedTaxState,
  RegionType,
  InsuranceOptions,
  DEFAULT_INSURANCE_OPTIONS,
  INSURANCE_RATES,
  getEmployerInsuranceRates,
  getRegionalMinimumWages,
  getMaxSocialInsuranceSalary,
  getFullEmployerCostResult,
  formatNumber,
  lowInsuranceSalaryWarning,
} from '@/lib/taxCalculator';
import { CurrencyInputIssues, MAX_MONTHLY_INCOME, parseCurrencyInput } from '@/utils/inputSanitizers';
import { EmployerCostTabState } from '@/lib/snapshotTypes';

// Tỷ lệ kiểu Việt Nam: 0,175 → "17,5%"
const pct = (rate: number) => `${(rate * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;

// Mốc so sánh; không có date = hôm nay
const PERIODS: { id: string; label: string; date?: Date }[] = [
  { id: 'now', label: 'Hiện nay' },
  { id: '2027-01', label: '01/2027', date: new Date(2027, 0, 1) },
  { id: '2027-02', label: '02–12/2027', date: new Date(2027, 1, 1) },
  { id: '2028', label: 'Từ 2028', date: new Date(2028, 0, 1) },
];

interface EmployerCostCalculatorProps {
  sharedState?: SharedTaxState;
  onStateChange?: (updates: Partial<SharedTaxState>) => void;
  tabState?: EmployerCostTabState;
  onTabStateChange?: (state: EmployerCostTabState) => void;
}

export default function EmployerCostCalculator({
  sharedState,
  onStateChange,
  tabState,
  onTabStateChange,
}: EmployerCostCalculatorProps) {
  // Local state - simple and direct
  const [grossSalary, setGrossSalary] = useState(sharedState?.grossIncome || 30_000_000);
  const [useDeclaredSalary, setUseDeclaredSalary] = useState(sharedState?.declaredSalary !== undefined);
  const [declaredSalary, setDeclaredSalary] = useState(sharedState?.declaredSalary || 0);
  const [dependents, setDependents] = useState(sharedState?.dependents ?? 0);
  const [region, setRegion] = useState<RegionType>(sharedState?.region ?? 1);
  const [insuranceOptions, setInsuranceOptions] = useState<InsuranceOptions>(
    sharedState?.insuranceOptions ?? DEFAULT_INSURANCE_OPTIONS
  );
  const [includeUnionFee, setIncludeUnionFee] = useState(tabState?.includeUnionFee ?? false);
  const [periodId, setPeriodId] = useState('now');
  const [grossWarning, setGrossWarning] = useState<string | null>(null);
  const [declaredWarning, setDeclaredWarning] = useState<string | null>(null);

  // Sync from shared state
  useEffect(() => {
    if (sharedState) {
      if (sharedState.grossIncome > 0) setGrossSalary(sharedState.grossIncome);
      setDependents(sharedState.dependents);
      setRegion(sharedState.region);
      if (sharedState.insuranceOptions) setInsuranceOptions(sharedState.insuranceOptions);

      const hasDeclared = sharedState.declaredSalary !== undefined;
      setUseDeclaredSalary(hasDeclared);
      if (hasDeclared && sharedState.declaredSalary !== undefined) {
        setDeclaredSalary(sharedState.declaredSalary);
      }
    }
  }, [
    sharedState?.grossIncome,
    sharedState?.dependents,
    sharedState?.region,
    sharedState?.insuranceOptions,
    sharedState?.declaredSalary,
  ]);

  // Sync from tab state
  useEffect(() => {
    if (tabState) {
      setIncludeUnionFee(tabState.includeUnionFee);
    }
  }, [tabState?.includeUnionFee]);

  // ========== INLINE CALCULATIONS - Recalculate on every render ==========

  // Thời điểm áp dụng đang chọn quyết định trần, tỷ lệ và biểu thuế
  const periodDate = PERIODS.find((p) => p.id === periodId)?.date;
  const calculationDate = periodDate ?? new Date();
  const regionalMinimumWages = getRegionalMinimumWages(calculationDate);
  const maxSocialInsuranceSalary = getMaxSocialInsuranceSalary(calculationDate);
  const employerRates = getEmployerInsuranceRates(calculationDate);

  // Bảo hiểm, kinh phí công đoàn, thuế: dùng engine trung tâm (trần theo ngày, biểu thuế hiện hành)
  const costInput = {
    grossIncome: grossSalary,
    declaredSalary: useDeclaredSalary && declaredSalary > 0 ? declaredSalary : undefined,
    dependents,
    region,
    insuranceOptions,
    includeUnionFee,
  };
  const cost = getFullEmployerCostResult({ ...costInput, calculationDate });
  const costDiff = periodDate
    ? cost.totalEmployerCost - getFullEmployerCostResult(costInput).totalEmployerCost
    : 0;
  const {
    bhxh: employerBhxh,
    bhyt: employerBhyt,
    bhtn: employerBhtn,
    unionFee: employerUnionFee,
    total: employerInsuranceTotal,
  } = cost.employerInsurance;
  const missingUnionFee = includeUnionFee
    ? 0
    : getFullEmployerCostResult({ ...costInput, includeUnionFee: true, calculationDate }).employerInsurance.unionFee;
  const employeeInsuranceTotal = cost.employeeInsurance.total;
  const tax = cost.employeeTax;
  const employeeNetIncome = cost.employeeNetIncome;
  const totalEmployerCost = cost.totalEmployerCost;
  const yearlyEmployerCost = cost.yearlyEmployerCost;
  const totalCostPercentOfGross = cost.totalCostPercentOfGross;

  // ========== HANDLERS ==========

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

  const handleGrossChange = (value: string) => {
    const parsed = parseCurrencyInput(value, { max: MAX_MONTHLY_INCOME });
    const numValue = parsed.value;
    setGrossWarning(buildWarning(parsed.issues, MAX_MONTHLY_INCOME));
    setGrossSalary(numValue);
    onStateChange?.({ grossIncome: numValue });
  };

  const handleDeclaredChange = (value: string) => {
    const parsed = parseCurrencyInput(value, { max: MAX_MONTHLY_INCOME });
    const numValue = parsed.value;
    setDeclaredWarning(buildWarning(parsed.issues, MAX_MONTHLY_INCOME));
    setDeclaredSalary(numValue);
    onStateChange?.({ declaredSalary: numValue });
  };

  const handleRegionChange = (value: RegionType) => {
    setRegion(value);
    onStateChange?.({ region: value });
  };

  const handleDependentsChange = (value: number) => {
    setDependents(value);
    onStateChange?.({ dependents: value });
  };

  const handleInsuranceChange = (key: keyof InsuranceOptions, checked: boolean) => {
    const newOptions = { ...insuranceOptions, [key]: checked };
    setInsuranceOptions(newOptions);
    onStateChange?.({ insuranceOptions: newOptions });
  };

  const handleUnionFeeChange = (checked: boolean) => {
    setIncludeUnionFee(checked);
    onTabStateChange?.({ includeUnionFee: checked, useNewLaw: true });
  };

  const handleDeclaredToggle = (checked: boolean) => {
    setUseDeclaredSalary(checked);
    if (!checked) {
      setDeclaredSalary(0);
      onStateChange?.({ declaredSalary: undefined });
    }
  };

  return (
    <div className="card">
      <h3 className="text-xl font-bold text-primary-700 mb-6 flex items-center gap-2">
        <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
        Chi phí nhà tuyển dụng
      </h3>

      {sharedState && (
        <div className="mb-4 px-3 py-2 bg-primary-50 border border-primary-200 rounded-lg text-sm text-primary-700 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
          Dữ liệu được đồng bộ với các tab khác
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Inputs */}
        <div className="space-y-4">
          {/* Thời điểm áp dụng */}
          <div>
            <label htmlFor="employer-cost-period" className="block text-sm font-medium text-primary-600 mb-1">
              Thời điểm áp dụng
            </label>
            <select
              id="employer-cost-period"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="w-full px-3 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          {/* Gross Salary */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-1">
              Lương GROSS hàng tháng
            </label>
            <input
              type="text"
              value={grossSalary > 0 ? formatNumber(grossSalary) : ''}
              onChange={(e) => handleGrossChange(e.target.value)}
              placeholder="30.000.000"
              className="w-full px-3 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            {grossWarning && (
              <p className="text-xs text-primary-700 mt-1">{grossWarning}</p>
            )}
          </div>

          {/* Declared Salary Toggle */}
          <div className="border border-line rounded-lg p-3 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={useDeclaredSalary}
                onChange={(e) => handleDeclaredToggle(e.target.checked)}
                className="w-4 h-4 text-primary-600 border-line rounded"
              />
              <span className="text-sm text-primary-600">Lương đóng BH khác lương thực</span>
            </label>
            {useDeclaredSalary && (
              <>
                <input
                  type="text"
                  value={declaredSalary > 0 ? formatNumber(declaredSalary) : ''}
                  onChange={(e) => handleDeclaredChange(e.target.value)}
                  placeholder="Lương đóng BHXH, BHYT, BHTN"
                  className="w-full px-3 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                {(declaredWarning ?? lowInsuranceSalaryWarning(declaredSalary)) && (
                  <p className="text-xs text-seal mt-1">{declaredWarning ?? lowInsuranceSalaryWarning(declaredSalary)}</p>
                )}
                <p className="text-xs text-primary-700">BH tính trên mức này - Thuế tính trên lương thực</p>
              </>
            )}
          </div>

          {/* Region */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-1">Vùng lương</label>
            <select
              value={region}
              onChange={(e) => handleRegionChange(Number(e.target.value) as RegionType)}
              className="w-full px-3 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              {([1, 2, 3, 4] as RegionType[]).map((r) => (
                <option key={r} value={r}>
                  {regionalMinimumWages[r].name} - {formatNumber(regionalMinimumWages[r].wage)} VND
                </option>
              ))}
            </select>
          </div>

          {/* Dependents */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-1">Người phụ thuộc</label>
            <select
              value={dependents}
              onChange={(e) => handleDependentsChange(Number(e.target.value))}
              className="w-full px-3 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              {[0, 1, 2, 3, 4, 5].map(n => (
                <option key={n} value={n}>{n} người</option>
              ))}
            </select>
          </div>

          {/* Insurance Options */}
          <div className="border border-line rounded-lg p-3 space-y-2">
            <div className="font-medium text-sm text-primary-600 mb-2">Bảo hiểm bắt buộc</div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={insuranceOptions.bhxh}
                onChange={(e) => handleInsuranceChange('bhxh', e.target.checked)}
                className="w-4 h-4 text-primary-600 border-line rounded"
              />
              <span className="text-sm">BHXH (NLĐ: {pct(INSURANCE_RATES.socialInsurance)}, DN: {pct(employerRates.socialInsurance)})</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={insuranceOptions.bhyt}
                onChange={(e) => handleInsuranceChange('bhyt', e.target.checked)}
                className="w-4 h-4 text-primary-600 border-line rounded"
              />
              <span className="text-sm">BHYT (NLĐ: {pct(INSURANCE_RATES.healthInsurance)}, DN: {pct(employerRates.healthInsurance)})</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={insuranceOptions.bhtn}
                onChange={(e) => handleInsuranceChange('bhtn', e.target.checked)}
                className="w-4 h-4 text-primary-600 border-line rounded"
              />
              <span className="text-sm">BHTN (NLĐ: {pct(INSURANCE_RATES.unemploymentInsurance)}, DN: {pct(employerRates.unemploymentInsurance)})</span>
            </label>
          </div>

          {/* Union Fee */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeUnionFee}
              onChange={(e) => handleUnionFeeChange(e.target.checked)}
              className="w-4 h-4 text-primary-600 border-line rounded"
            />
            <span className="text-sm text-primary-600">Kinh phí công đoàn (DN: {pct(employerRates.unionFee)}, bắt buộc)</span>
          </label>

        </div>

        {/* Right: Results */}
        <div className="space-y-4">
          {grossSalary > 0 ? (
            <>
              {/* Total Cost Highlight */}
              <div className="bg-primary-700 rounded-xl p-4 text-white">
                <div className="text-sm opacity-90 mb-1">Tổng chi phí doanh nghiệp</div>
                <div className="text-3xl font-bold">{formatNumber(totalEmployerCost)} VND</div>
                <div className="text-sm opacity-90 mt-1">
                  = {pct(totalCostPercentOfGross / 100)} lương GROSS
                </div>
                {missingUnionFee > 0 && (
                  <div className="text-sm opacity-90 mt-1">
                    Chưa gồm kinh phí công đoàn {pct(employerRates.unionFee)}: +{formatNumber(missingUnionFee)} VND/tháng
                  </div>
                )}
                {periodDate && (
                  <div className="text-sm opacity-90 mt-1">
                    So với hiện nay: {Math.round(costDiff) === 0
                      ? 'không đổi'
                      : `${costDiff > 0 ? '+' : '−'}${formatNumber(Math.abs(costDiff))} VND/tháng`}
                  </div>
                )}
              </div>

              {/* Breakdown Table */}
              <div className="bg-primary-50 rounded-xl p-4">
                <div className="font-medium text-primary-700 mb-3">Chi tiết chi phí</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-primary-500">Lương GROSS</span>
                    <span className="font-medium">{formatNumber(grossSalary)}</span>
                  </div>
                  <div className="border-t border-line pt-2 mt-2">
                    <div className="text-xs text-primary-400 mb-2">BẢO HIỂM PHÍA CÔNG TY</div>
                  </div>
                  {employerBhxh > 0 && (
                    <div className="flex justify-between text-primary-500">
                      <span>BHXH ({pct(employerRates.socialInsurance)})</span>
                      <span className="text-seal">+{formatNumber(employerBhxh)}</span>
                    </div>
                  )}
                  {employerBhyt > 0 && (
                    <div className="flex justify-between text-primary-500">
                      <span>BHYT ({pct(employerRates.healthInsurance)})</span>
                      <span className="text-seal">+{formatNumber(employerBhyt)}</span>
                    </div>
                  )}
                  {employerBhtn > 0 && (
                    <div className="flex justify-between text-primary-500">
                      <span>BHTN ({pct(employerRates.unemploymentInsurance)})</span>
                      <span className="text-seal">+{formatNumber(employerBhtn)}</span>
                    </div>
                  )}
                  {employerUnionFee > 0 && (
                    <div className="flex justify-between text-primary-500">
                      <span>Kinh phí công đoàn ({pct(employerRates.unionFee)})</span>
                      <span className="text-seal">+{formatNumber(employerUnionFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-line font-medium">
                    <span>Tổng công ty đóng thêm</span>
                    <span className="text-seal">+{formatNumber(employerInsuranceTotal)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-line font-bold text-base">
                    <span>TỔNG CHI PHÍ</span>
                    <span className="text-primary-600">{formatNumber(totalEmployerCost)}</span>
                  </div>
                </div>
              </div>

              {/* Yearly Summary */}
              <div className="bg-seal/5 border border-seal/20 rounded-xl p-4">
                <div className="font-medium text-primary-700 mb-1">Chi phí cả năm</div>
                <div className="text-2xl font-bold text-primary-700">
                  {formatNumber(yearlyEmployerCost)} VND
                </div>
                <div className="text-sm text-primary-700 mt-1">
                  Cộng 12 tháng năm {calculationDate.getFullYear()}, trần và tỷ lệ đóng theo từng tháng
                </div>
              </div>

              {/* Employee Perspective */}
              <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
                <div className="font-medium text-primary-700 mb-3">Góc nhìn người lao động</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-primary-700">Lương GROSS nhận</span>
                    <span className="font-medium">{formatNumber(grossSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-primary-700">Bảo hiểm (NLĐ đóng)</span>
                    <span className="text-seal">-{formatNumber(employeeInsuranceTotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-primary-700">Thuế TNCN</span>
                    <span className="text-seal">-{formatNumber(tax)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-primary-200 font-bold">
                    <span className="text-primary-700">Thực nhận (NET)</span>
                    <span className="text-rise">{formatNumber(employeeNetIncome)}</span>
                  </div>
                </div>
              </div>

              {/* Efficiency Ratio */}
              <div className="bg-primary-50 rounded-xl p-4 text-center">
                <div className="text-sm text-primary-500 mb-1">Tỷ lệ hiệu quả</div>
                <div className="text-2xl font-bold text-primary-700">
                  {pct(totalEmployerCost > 0 ? employeeNetIncome / totalEmployerCost : 0)}
                </div>
                <div className="text-xs text-primary-400 mt-1">
                  (NLĐ thực nhận / DN chi trả)
                </div>
              </div>
            </>
          ) : (
            <div className="text-center text-primary-400 py-8">
              Nhập lương GROSS để xem chi phí
            </div>
          )}
        </div>
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-primary-50 border border-line rounded-xl p-4">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="text-sm text-primary-500">
            <div className="font-medium mb-1">Lưu ý về bảo hiểm</div>
            <ul className="list-disc list-inside space-y-1 text-primary-400">
              <li>BHXH, BHYT: mức đóng tối đa 20 lần lương cơ sở ({formatNumber(maxSocialInsuranceSalary)} đồng)</li>
              <li>BHTN: mức đóng tối đa 20 lần lương tối thiểu vùng</li>
              <li>Kinh phí công đoàn: 2% quỹ tiền lương làm căn cứ đóng BHXH, bắt buộc với doanh nghiệp (Luật Công đoàn 2024 Điều 29)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
