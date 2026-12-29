'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import {
  SharedTaxState,
  RegionType,
  DEFAULT_INSURANCE_OPTIONS,
  getRegionalMinimumWages,
  formatNumber,
} from '@/lib/taxCalculator';
import { CurrencyInputIssues, MAX_MONTHLY_INCOME, parseCurrencyInput } from '@/utils/inputSanitizers';
import {
  CompanyOffer,
  ComparisonResult,
  createDefaultCompanyOffer,
  compareCompanyOffers,
  EXAMPLE_OFFERS,
} from '@/lib/salaryComparisonCalculator';
import { SalaryComparisonTabState } from '@/lib/snapshotTypes';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';
import DetailTable from '@/components/YearlyComparison/YearlySummary';

// Component for decimal number input that allows typing "1.5", "2.5" etc.
function DecimalInput({
  value,
  onChange,
  placeholder,
  className,
  max = 12,
}: {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  max?: number;
}) {
  const [localValue, setLocalValue] = useState(value > 0 ? String(value) : '');

  // Sync from parent when value changes externally
  useEffect(() => {
    const numLocal = parseFloat(localValue) || 0;
    if (value !== numLocal) {
      setLocalValue(value > 0 ? String(value) : '');
    }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    // Allow digits and one decimal point
    const filtered = input.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
    setLocalValue(filtered);

    // Only update parent if it's a valid complete number
    const num = parseFloat(filtered);
    if (!isNaN(num) && !filtered.endsWith('.')) {
      onChange(Math.min(max, num));
    }
  };

  const handleBlur = () => {
    const num = parseFloat(localValue) || 0;
    const clamped = Math.min(max, num);
    onChange(clamped);
    setLocalValue(clamped > 0 ? String(clamped) : '');
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      value={localValue}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={className}
    />
  );
}

interface SalaryComparisonProps {
  sharedState?: SharedTaxState;
  onStateChange?: (updates: Partial<SharedTaxState>) => void;
  tabState?: SalaryComparisonTabState;
  onTabStateChange?: (state: SalaryComparisonTabState) => void;
}

export default function SalaryComparison({
  sharedState,
  onStateChange,
  tabState,
  onTabStateChange,
}: SalaryComparisonProps) {
  // Get date-aware regional minimum wages
  const regionalMinimumWages = useMemo(() => getRegionalMinimumWages(new Date()), []);

  const isLocalChange = useRef(false);

  const [companies, setCompanies] = useState<CompanyOffer[]>(
    tabState?.companies ?? [
      createDefaultCompanyOffer('company-1', 'Công ty A'),
      createDefaultCompanyOffer('company-2', 'Công ty B'),
    ]
  );
  const [dependents, setDependents] = useState(sharedState?.dependents || 0);
  const [inputWarning, setInputWarning] = useState<string | null>(null);

  // Sync từ shared state - chỉ lấy dependents
  useEffect(() => {
    if (sharedState && !isLocalChange.current) {
      setDependents(sharedState.dependents);
    }
    isLocalChange.current = false;
  }, [sharedState]);

  // Sync from tab state
  useEffect(() => {
    if (tabState) {
      // Ensure companies array is never empty
      const validCompanies = tabState.companies?.length > 0 ? tabState.companies : [
        createDefaultCompanyOffer('company-1', 'Công ty A'),
        createDefaultCompanyOffer('company-2', 'Công ty B'),
      ];
      setCompanies(validCompanies);
    }
  }, [tabState]);

  // Tính toán kết quả
  const result: ComparisonResult | null = useMemo(() => {
    const validCompanies = companies.filter(c => c.grossSalary > 0);
    if (validCompanies.length < 2) return null;

    return compareCompanyOffers(validCompanies, dependents, true);
  }, [companies, dependents]);

  // Shown while no salary is entered; never written to state, URL or snapshot
  const exampleResult = useMemo(() => compareCompanyOffers(EXAMPLE_OFFERS, dependents, true), [dependents]);
  const untouched = companies.every(c => !c.grossSalary);
  const shown = result ?? (untouched ? exampleResult : null);

  const addCompany = () => {
    if (companies.length >= 4) return;
    const newId = `company-${Date.now()}`;
    const names = ['A', 'B', 'C', 'D'];
    const newName = `Công ty ${names[companies.length] || (companies.length + 1)}`;
    const newCompanies = [...companies, createDefaultCompanyOffer(newId, newName)];
    setCompanies(newCompanies);
    onTabStateChange?.({ companies: newCompanies, useNewLaw: true });
  };

  const removeCompany = (id: string) => {
    if (companies.length <= 2) return;
    const newCompanies = companies.filter(c => c.id !== id);
    setCompanies(newCompanies);
    onTabStateChange?.({ companies: newCompanies, useNewLaw: true });
  };

  const updateCompany = (id: string, updates: Partial<CompanyOffer>) => {
    const newCompanies = companies.map(c => c.id === id ? { ...c, ...updates } : c);
    setCompanies(newCompanies);
    onTabStateChange?.({ companies: newCompanies, useNewLaw: true });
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

  const handleMoneyChange = (
    companyId: string,
    field: 'grossSalary' | 'otherBenefits',
    rawValue: string
  ) => {
    const parsed = parseCurrencyInput(rawValue, { max: MAX_MONTHLY_INCOME });
    setInputWarning(buildWarning(parsed.issues, MAX_MONTHLY_INCOME));
    updateCompany(companyId, { [field]: parsed.value });
  };

  const fillExample = () => {
    const example = EXAMPLE_OFFERS.map(c => ({ ...c }));
    setCompanies(example);
    onTabStateChange?.({ companies: example, useNewLaw: true });
  };

  // Verdict: the best annual take-home against the runner-up, all from numeric result fields
  const ranked = (shown?.companies ?? [])
    .map((c, i) => ({ ...c, label: c.companyName || `Công ty ${i + 1}`, index: i }))
    .sort((x, y) => y.annualNet - x.annualNet);
  const [best, second] = ranked;
  const gap = best && second ? best.annualNet - second.annualNet : 0;
  const monthlyGap = best && second ? second.monthlyTotal - best.monthlyTotal : 0;

  return (
    <div className="card">
      <h3 className="text-xl font-bold text-primary-700 mb-4">So sánh lương giữa các công ty</h3>

      {untouched && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-dashed border-primary-300 px-4 py-3">
          <p className="min-w-0 flex-1 basis-60 text-primary-700">
            <span className="stamp stamp-flat mr-2">Ví dụ</span>
            Đây là ví dụ. Nhập lương hai công ty của bạn để thay.
          </p>
          <button
            type="button"
            onClick={fillExample}
            className="min-h-[44px] px-4 rounded-lg border border-primary-600 text-sm font-semibold text-primary-700 hover:bg-primary-50"
          >
            Điền ví dụ vào ô
          </button>
        </div>
      )}

      {best && second && (
        <Verdict
          why={
            monthlyGap > 0
              ? 'Đừng chỉ nhìn lương tháng: thưởng quyết định thu nhập cả năm.'
              : 'Tính cả lương, thưởng, phụ cấp, sau bảo hiểm bắt buộc và thuế cả năm.'
          }
        >
          {gap === 0
            ? `${best.label} và ${second.label} cho thực nhận cả năm bằng nhau: ${formatNumber(best.annualNet)} đ.`
            : `${best.label} thực nhận cả năm nhiều hơn ${second.label} ${formatNumber(gap)} đ${
                monthlyGap > 0
                  ? `, dù lương tháng về tài khoản của ${second.label} cao hơn ${formatNumber(monthlyGap)} đ.`
                  : '.'
              }`}
        </Verdict>
      )}

      {inputWarning && (
        <div className="mt-4 text-xs text-primary-700 bg-seal/5 border border-seal/20 rounded-lg px-3 py-2">
          {inputWarning}
        </div>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-primary-500">
              Người phụ thuộc:
              <select
                value={dependents}
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  isLocalChange.current = true;
                  setDependents(value);
                  onStateChange?.({ dependents: value });
                }}
                className="min-h-[44px] px-3 border border-line rounded-lg bg-white text-primary-700 focus:ring-2 focus:ring-primary-500"
              >
                {Array.from({ length: Math.max(10, dependents) + 1 }, (_, n) => (
                  <option key={n} value={n}>{n} người</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={addCompany}
              disabled={companies.length >= 4}
              className="min-h-[44px] px-3 text-sm font-semibold rounded-lg border border-primary-600 text-primary-600 hover:bg-primary-50 disabled:border-line disabled:text-primary-300 disabled:cursor-not-allowed"
            >
              + Thêm công ty
            </button>
          </div>

      {/* Company Inputs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1">
        {companies.map((company, index) => (
          <div
            key={company.id}
            className="min-w-0 border border-line rounded-[10px] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <input
                type="text"
                value={company.name}
                onChange={(e) => updateCompany(company.id, { name: e.target.value })}
                aria-label="Tên công ty"
                className="min-w-0 flex-1 min-h-[44px] font-bold text-primary-700 bg-transparent border-b border-line hover:border-primary-300 focus:border-primary-500 px-1"
              />
              {companies.length > 2 && (
                <button
                  onClick={() => removeCompany(company.id)}
                  aria-label={`Xóa ${company.name}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-primary-400 hover:text-seal"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-primary-500 mb-1">Lương GROSS</label>
                <input
                  type="text"
                  value={company.grossSalary > 0 ? formatNumber(company.grossSalary) : ''}
                  onChange={(e) => handleMoneyChange(company.id, 'grossSalary', e.target.value)}
                  placeholder="30.000.000"
                  className="font-data w-full min-w-0 min-h-[44px] px-2 py-1.5 text-sm border border-line rounded-lg focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-xs text-primary-500 mb-1">Vùng</label>
                <select
                  value={company.region}
                  onChange={(e) => updateCompany(company.id, { region: parseInt(e.target.value) as RegionType })}
                  className="font-data w-full min-w-0 min-h-[44px] px-2 py-1.5 text-sm border border-line rounded-lg focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                >
                  {Object.entries(regionalMinimumWages).map(([key, info]) => (
                    <option key={key} value={Number(key)}>{info.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-primary-500 mb-1">Thưởng (tháng)</label>
                <DecimalInput
                  value={company.bonusMonths}
                  onChange={(value) => updateCompany(company.id, { bonusMonths: value })}
                  placeholder="0"
                  className="font-data w-full min-w-0 min-h-[44px] px-2 py-1.5 text-sm border border-line rounded-lg focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-xs text-primary-500 mb-1">Phụ cấp/tháng</label>
                <input
                  type="text"
                  value={company.otherBenefits > 0 ? formatNumber(company.otherBenefits) : ''}
                  onChange={(e) => handleMoneyChange(company.id, 'otherBenefits', e.target.value)}
                  placeholder="0"
                  className="font-data w-full min-w-0 min-h-[44px] px-2 py-1.5 text-sm border border-line rounded-lg focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={company.hasInsurance}
                onChange={(e) => updateCompany(company.id, { hasInsurance: e.target.checked })}
                className="w-4 h-4 text-primary-600 border-line rounded"
              />
              <span className="text-xs text-primary-500">Có đóng BHXH</span>
            </label>
          </div>
        ))}
      </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-8">
          {shown ? (
            <>
              {untouched && <span className="stamp stamp-flat">Ví dụ</span>}
              <CompareBars
                caption="Thu nhập cả năm của từng công ty, chia thành thực nhận, bảo hiểm và thuế"
                better="higher"
                legend={[
                  { key: 'net', label: 'Thực nhận' },
                  { key: 'insurance', label: 'Bảo hiểm' },
                  { key: 'tax', label: 'Thuế' },
                ]}
                rows={shown.companies.map((c, i) => ({
                  label: c.companyName || `Công ty ${i + 1}`,
                  note: 'thực nhận cả năm',
                  segments: [
                    { key: 'net', value: Math.max(0, c.annualNet) },
                    { key: 'insurance', value: c.annualInsurance },
                    { key: 'tax', value: c.annualTax },
                  ],
                  value: c.annualNet,
                  delta: i === 0 ? undefined : c.annualNet - shown.companies[0].annualNet,
                  emphasis: i === best.index,
                }))}
              />
              <DetailTable
                best={best.index}
                columns={shown.companies.map((c, i) => c.companyName || `Công ty ${i + 1}`)}
                rows={([
                  ['Lương GROSS/tháng', c => c.monthlyGross],
                  ['Bảo hiểm/tháng', c => -c.monthlyInsurance],
                  ['Thuế tạm tính/tháng', c => -c.monthlyTax],
                  ['Phụ cấp/tháng', c => c.monthlyBenefits],
                  ['Về tài khoản/tháng', c => c.monthlyTotal, true],
                  ['Lương 12 tháng', c => c.annualGross],
                  ['Thưởng', c => c.annualBonus],
                  ['Tổng thu nhập năm', c => c.annualTotalGross],
                  ['Bảo hiểm năm', c => -c.annualInsurance],
                  ['Thuế cả năm', c => -c.annualTax],
                  ['Thực nhận cả năm', c => c.annualNet, true],
                ] as [string, (c: ComparisonResult['companies'][number]) => number, boolean?][]).map(([label, get, strong]) => ({
                  label,
                  strong,
                  values: shown.companies.map(c => formatNumber(get(c) || 0)),
                })).concat({
                  label: 'Thuế suất thực tế',
                  strong: undefined,
                  values: shown.companies.map(c => `${c.effectiveRate.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`),
                })}
              />
            </>
          ) : (
            <p className="text-sm text-primary-500">Nhập thêm lương một công ty nữa để so sánh.</p>
          )}
        </div>
      </div>

      <div className="mt-6 bg-primary-50 border border-primary-200 rounded-[10px] p-4 text-sm text-primary-500">
        <div className="font-medium mb-1 text-primary-700">Hướng dẫn</div>
        <ul className="list-disc list-inside space-y-1">
          <li>Thuế cả năm tính theo quyết toán: thưởng gộp vào thu nhập năm. Tháng nhận thưởng công ty có thể khấu trừ tạm nhiều hơn, phần chênh được hoàn hoặc bù trừ khi quyết toán.</li>
          <li>Phụ cấp được giả định là <strong>không chịu thuế</strong> (công tác phí theo quy chế, ăn trưa đến 1,2 triệu/tháng...).</li>
          <li>Nếu phụ cấp của bạn <strong>chịu thuế</strong>, hãy cộng vào lương GROSS thay vì nhập riêng.</li>
          <li>Vùng lương ảnh hưởng đến mức đóng BHTN tối đa.</li>
        </ul>
      </div>
    </div>
  );
}
