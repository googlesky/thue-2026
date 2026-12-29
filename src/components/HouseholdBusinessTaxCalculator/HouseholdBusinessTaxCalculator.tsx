'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  HouseholdBusiness,
  calculateHouseholdBusinessTax,
  createEmptyBusiness,
  getRevenueThreshold,
  getMonthlyThreshold,
  compareTaxMethods,
  formatCurrency,
  formatRate,
  formatTy,
  BUSINESS_CATEGORY_LABELS,
  BUSINESS_CATEGORY_DESCRIPTIONS,
  COMMON_BUSINESS_EXAMPLES,
  PIT_RATES,
  PIT_RATES_2025,
  getDirectVatRate,
  getBusinessPitReductionRate,
  INCOME_TAX_BRACKETS_2026,
  getPercentageMethodMaxRevenue,
  isIncomeMethodForced,
  getTaxMethodLabel,
  getTaxMethodDescription,
  BusinessCategory,
  TaxMethod,
  BUSINESS_TAX_YEARS,
  BusinessTaxYear,
  getDefaultBusinessYear,
} from '@/lib/householdBusinessTaxCalculator';
import { getOwnerSocialInsuranceAnnual } from '@/lib/businessFormComparisonCalculator';
import { BusinessYearCompare } from '@/components/BusinessYearCompare';
import { CheckField } from '@/components/OtherTaxes/fields';

export function HouseholdBusinessTaxCalculator() {
  const [businesses, setBusinesses] = useState<HouseholdBusiness[]>([
    createEmptyBusiness(),
  ]);
  const [year, setYear] = useState<BusinessTaxYear>(() => getDefaultBusinessYear());
  const [taxMethod, setTaxMethod] = useState<TaxMethod>('khoan');
  const [showMethodComparison, setShowMethodComparison] = useState(false);

  const result = useMemo(
    () => calculateHouseholdBusinessTax({ businesses, year, taxMethod }),
    [businesses, year, taxMethod]
  );

  // So sánh phương pháp (từ kỳ 2026)
  const methodComparison = useMemo(() => {
    if (year >= 2026 && businesses.some(b => b.monthlyRevenue > 0)) {
      return compareTaxMethods(businesses, year);
    }
    return null;
  }, [businesses, year]);

  // Add business
  const addBusiness = useCallback(() => {
    setBusinesses((prev) => [...prev, createEmptyBusiness()]);
  }, []);

  // Remove business
  const removeBusiness = useCallback((id: string) => {
    setBusinesses((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // Update business
  const updateBusiness = useCallback(
    (id: string, updates: Partial<HouseholdBusiness>) => {
      setBusinesses((prev) =>
        prev.map((b) => (b.id === id ? { ...b, ...updates } : b))
      );
    },
    []
  );

  const threshold = getRevenueThreshold(year);
  const monthlyThreshold = getMonthlyThreshold(year);
  const isAboveThreshold = result.summary.totalAnnualRevenue > threshold;
  // Phương pháp thực tế áp dụng (từ 2027, DT trên 10 tỷ: bắt buộc phương pháp thu nhập)
  const effectiveMethod = result.summary.taxMethod;
  const percentageLocked = isIncomeMethodForced(year, result.summary.totalAnnualRevenue);
  const keptPercentage2026 = year === 2026 && result.summary.totalAnnualRevenue > getPercentageMethodMaxRevenue(2026);
  const isPercentage = year >= 2026 && effectiveMethod === 'khoan';
  const pitRates = year >= 2026 ? PIT_RATES : PIT_RATES_2025;
  const threshold2026 = formatTy(getRevenueThreshold(2026));
  const maxPercentage = formatTy(getPercentageMethodMaxRevenue(year));
  const reductionRate = getBusinessPitReductionRate(year, result.summary.totalAnnualRevenue);

  // Cùng số liệu ở mọi năm, giữ phương pháp đang chọn (engine tự ép khi vượt mức)
  const yearly = BUSINESS_TAX_YEARS.map((y) => ({ year: y, summary: calculateHouseholdBusinessTax({ businesses, year: y, taxMethod }).summary }));
  const forcedYears = yearly.filter((r) => r.year >= 2026 && taxMethod === 'khoan' && r.summary.taxMethod === 'income').map((r) => r.year);
  const missingExpenseYears = yearly
    .filter((r) => r.summary.taxMethod === 'income' && r.summary.totalPIT > 0 && r.summary.totalAnnualExpenses === 0)
    .map((r) => r.year);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <h2 className="text-xl font-bold text-primary-700 mb-1">
          Thuế hộ kinh doanh, cá nhân kinh doanh
        </h2>
        <p className="text-primary-500 text-sm">
          Theo Luật Thuế TNCN 109/2025/QH15 (sửa đổi bởi Luật 09/2026/QH16) và NĐ 68/2026/NĐ-CP (sửa đổi bởi NĐ 141/2026/NĐ-CP).
          Từ kỳ tính thuế 2026, doanh thu năm từ {formatCurrency(getRevenueThreshold(2026))} trở xuống không phải nộp TNCN, GTGT; bỏ thuế khoán từ 01/01/2026.
        </p>

        {/* Year selector */}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-primary-600">Năm:</label>
            <div className="flex flex-wrap gap-2">
              {BUSINESS_TAX_YEARS.map((y) => (
                <button
                  key={y}
                  onClick={() => setYear(y)}
                  aria-pressed={year === y}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    year === y
                      ? 'bg-primary-600 text-white'
                      : 'bg-primary-50 text-primary-600 hover:bg-primary-100'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* Chọn phương pháp: từ kỳ 2026 */}
          {year >= 2026 && (
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-primary-600">Phương pháp:</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setTaxMethod('khoan')}
                  disabled={percentageLocked}
                  title={percentageLocked ? `Doanh thu trên ${maxPercentage}: không được chọn tỷ lệ % trên doanh thu` : undefined}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    effectiveMethod === 'khoan'
                      ? 'bg-primary-600 text-white'
                      : 'bg-primary-50 text-primary-600 hover:bg-primary-100'
                  }`}
                >
                  Tỷ lệ %
                </button>
                <button
                  onClick={() => setTaxMethod('income')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    effectiveMethod === 'income'
                      ? 'bg-primary-600 text-white'
                      : 'bg-primary-50 text-primary-600 hover:bg-primary-100'
                  }`}
                >
                  Thu nhập
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tax method description */}
        {year >= 2026 && (
          <div className="mt-3 p-3 rounded-lg bg-primary-50 border border-primary-200 text-sm">
            <div className="font-medium text-primary-700">{getTaxMethodLabel(effectiveMethod, year)}</div>
            <div className="text-primary-700 mt-1">{getTaxMethodDescription(effectiveMethod, year)}</div>
            {percentageLocked && (
              <div className="text-primary-700 mt-1 font-medium">
                Tổng doanh thu trên {maxPercentage}: bắt buộc phương pháp thu nhập (NĐ 68/2026 Điều 4.5).
              </div>
            )}
            {keptPercentage2026 && (
              <div className="text-primary-700 mt-1 font-medium">
                Doanh thu năm 2026 trên {maxPercentage}: nếu đã chọn tỷ lệ % từ đầu năm, bạn được giữ tỷ lệ % đến hết năm 2026 (Công văn 9929/CT-QLNT ngày 24/12/2026). Nếu ngay từ đầu năm bạn đã thuộc diện doanh thu trên {maxPercentage} (không được chọn tỷ lệ %), hãy chọn phương pháp thu nhập.
              </div>
            )}
          </div>
        )}

        {/* Threshold info */}
        <div className="mt-4 p-4 rounded-xl bg-primary-50 border border-primary-200">
          <div className="font-semibold text-primary-700">
            Ngưỡng doanh thu năm {year}: {formatCurrency(threshold)}/năm
          </div>
          <div className="text-sm text-primary-700">
            Tương đương ~{formatCurrency(monthlyThreshold)}/tháng
          </div>
          <div className="mt-2 text-sm text-primary-700 space-y-1">
            {year >= 2026 ? (
              <>
                <p><strong>Từ ngưỡng trở xuống:</strong> không nộp TNCN, GTGT; vẫn phải thông báo doanh thu (Mẫu 01/TKN-CNKD) chậm nhất ngày 31/01 năm sau.</p>
                <p><strong>Trên ngưỡng:</strong> khai GTGT, TNCN theo quý từ quý có doanh thu lũy kế vượt ngưỡng; bắt buộc dùng hóa đơn điện tử.</p>
                <p className="text-primary-700">
                  TNCN tính trên phần doanh thu vượt ngưỡng (tỷ lệ %) hoặc trên lợi nhuận (phương pháp thu nhập); GTGT tính trên toàn bộ doanh thu.
                </p>
              </>
            ) : (
              <>
                <p><strong>Từ ngưỡng trở xuống:</strong> không nộp TNCN, GTGT.</p>
                <p><strong>Trên ngưỡng:</strong> nộp thuế khoán hoặc kê khai theo quy định năm 2025, tính trên toàn bộ doanh thu.</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tax rates reference */}
      <div className="card">
        <h3 className="font-semibold text-primary-700 mb-4">
          {year === 2025
            ? 'Biểu thuế khoán năm 2025 (trên toàn bộ doanh thu)'
            : effectiveMethod === 'income'
              ? 'Biểu thuế suất phương pháp thu nhập'
              : `Biểu thuế: ${getTaxMethodLabel('khoan', year)}`}
        </h3>

        {year >= 2026 && effectiveMethod === 'income' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="text-left py-2 px-3 font-medium text-primary-500">Doanh thu năm</th>
                  <th className="text-center py-2 px-3 font-medium text-primary-500">Thuế TNCN</th>
                  <th className="text-left py-2 px-3 font-medium text-primary-500">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-line">
                  <td className="py-3 px-3 font-medium">Từ {threshold2026} trở xuống</td>
                  <td className="text-center py-3 px-3">
                    <span className="px-2 py-1 rounded bg-primary-50 text-primary-700 font-medium">0%</span>
                  </td>
                  <td className="py-3 px-3 text-primary-400">Không nộp TNCN, GTGT</td>
                </tr>
                {INCOME_TAX_BRACKETS_2026.map((bracket, index) => (
                  <tr key={index} className="border-b border-line">
                    <td className="py-3 px-3 font-medium">
                      Trên {formatTy(bracket.min)}{bracket.max === Infinity ? '' : ` đến ${formatTy(bracket.max)}`}
                    </td>
                    <td className="text-center py-3 px-3">
                      <span className="px-2 py-1 rounded bg-primary-50 text-primary-700 font-medium">
                        {formatRate(bracket.rate)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-primary-400">
                      Tính trên (Doanh thu − Chi phí)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-primary-400">
              Lưu ý: Thuế GTGT tính riêng theo tỷ lệ ngành nghề trên toàn bộ doanh thu. Nhiều hoạt động: thu nhập tính thuế là tổng (Doanh thu − Chi phí) của mọi hoạt động, lỗ hoạt động này bù lãi hoạt động khác (diễn giải Luật 109/2025 Điều 7.2.a).
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="text-left py-2 px-3 font-medium text-primary-500">Ngành nghề</th>
                  <th className="text-center py-2 px-3 font-medium text-primary-500">Thuế TNCN</th>
                  <th className="text-center py-2 px-3 font-medium text-primary-500">Thuế GTGT</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(BUSINESS_CATEGORY_LABELS).map(([key, label]) => {
                  const category = key as BusinessCategory;
                  return (
                    <tr key={key} className="border-b border-line">
                      <td className="py-3 px-3">
                        <div className="font-medium text-primary-700">{label}</div>
                        <div className="text-xs text-primary-400">
                          {COMMON_BUSINESS_EXAMPLES.find(e => e.category === category)?.examples.slice(0, 2).join(', ')}
                        </div>
                      </td>
                      <td className="text-center py-3 px-3">
                        <span className="px-2 py-1 rounded bg-primary-50 text-primary-700 font-medium whitespace-nowrap">
                          {formatRate(pitRates[category])}
                        </span>
                      </td>
                      <td className="text-center py-3 px-3">
                        <span className="px-2 py-1 rounded bg-primary-50 text-primary-700 font-medium whitespace-nowrap">
                          {formatRate(getDirectVatRate(category, year))}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {year >= 2026 && (
              <p className="mt-2 text-xs text-primary-400">
                Năm {year}: TNCN tính trên (Doanh thu − {threshold2026}), GTGT tính trên toàn bộ doanh thu. Nhiều ngành: mức trừ {threshold2026} được trừ vào ngành có tỷ lệ cao nhất trước, phần chưa trừ hết trừ tiếp vào ngành khác (NĐ 68/2026 Điều 4.3).
              </p>
            )}
          </div>
        )}
      </div>

      {/* Businesses input */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-primary-700">Hoạt động kinh doanh</h3>
          <button
            onClick={addBusiness}
            className="px-3 py-2 min-h-[44px] whitespace-nowrap text-sm font-medium rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 transition-colors"
          >
            + Thêm hoạt động
          </button>
        </div>

        <div className="space-y-4">
          {businesses.map((business, index) => (
            <div
              key={business.id}
              className="p-4 bg-primary-50 rounded-xl border border-line"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium text-primary-600">
                  Hoạt động #{index + 1}
                </span>
                {businesses.length > 1 && (
                  <button
                    onClick={() => removeBusiness(business.id)}
                    className="text-seal hover:text-seal text-sm"
                  >
                    Xóa
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Business name */}
                <div>
                  <label className="block text-sm text-primary-500 mb-1">
                    Tên hoạt động
                  </label>
                  <input
                    type="text"
                    value={business.name}
                    onChange={(e) =>
                      updateBusiness(business.id, { name: e.target.value })
                    }
                    placeholder="VD: Cửa hàng tạp hóa"
                    className="input-field w-full"
                  />
                </div>

                {/* Business category */}
                <div>
                  <label className="block text-sm text-primary-500 mb-1">
                    Ngành nghề
                  </label>
                  <select
                    value={business.category}
                    onChange={(e) =>
                      updateBusiness(business.id, {
                        category: e.target.value as BusinessCategory,
                        // Đổi ngành: về mặc định của ngành mới
                        vatReduced: undefined,
                        mealExempt: undefined,
                      })
                    }
                    className="input-field w-full"
                  >
                    {Object.entries(BUSINESS_CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Monthly revenue */}
                <div>
                  <label className="block text-sm text-primary-500 mb-1">
                    Doanh thu/tháng
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={business.monthlyRevenue === 0 ? '' : business.monthlyRevenue.toLocaleString('vi-VN')}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^\d]/g, '');
                      updateBusiness(business.id, {
                        monthlyRevenue: parseInt(value) || 0,
                      });
                    }}
                    placeholder="VD: 50.000.000"
                    className="input-field w-full"
                  />
                </div>

                {/* Monthly expenses */}
                <div>
                  <label className="block text-sm text-primary-500 mb-1">
                    Chi phí/tháng (có hóa đơn)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={business.monthlyExpenses === 0 ? '' : business.monthlyExpenses.toLocaleString('vi-VN')}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^\d]/g, '');
                      updateBusiness(business.id, {
                        monthlyExpenses: parseInt(value) || 0,
                      });
                    }}
                    placeholder="VD: 30.000.000"
                    className="input-field w-full"
                  />
                </div>

                {/* Operating months */}
                <div>
                  <label className="block text-sm text-primary-500 mb-1">
                    Số tháng hoạt động
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={business.operatingMonths || ''}
                    onChange={(e) =>
                      updateBusiness(business.id, {
                        operatingMonths: Math.max(0, Math.min(12, parseInt(e.target.value) || 0)),
                      })
                    }
                    onBlur={() => {
                      if (!business.operatingMonths) updateBusiness(business.id, { operatingMonths: 12 });
                    }}
                    className="input-field w-full"
                  />
                </div>

                {/* Checkboxes */}
                <div className="flex flex-col gap-2 pt-2">
                  <CheckField
                    label="Đã đăng ký kinh doanh"
                    checked={business.hasBusinessLicense}
                    onChange={(hasBusinessLicense) => updateBusiness(business.id, { hasBusinessLicense })}
                  />
                  {year === 2026 && (
                    <CheckField
                      label="Ngành được giảm 20% tỷ lệ GTGT"
                      checked={business.vatReduced ?? business.category !== 'other'}
                      onChange={(vatReduced) => updateBusiness(business.id, { vatReduced })}
                    />
                  )}
                  {year >= 2027 && business.category === 'production' && (
                    <CheckField
                      label="Suất ăn cho trường học, cơ sở khám chữa bệnh (miễn TNCN từ 2027)"
                      checked={business.mealExempt ?? false}
                      onChange={(mealExempt) => updateBusiness(business.id, { mealExempt })}
                    />
                  )}
                </div>
              </div>

              {/* Category description */}
              <div className="mt-3 p-3 rounded-lg bg-primary-50 text-sm text-primary-700">
                <strong>Mô tả:</strong> {BUSINESS_CATEGORY_DESCRIPTIONS[business.category]}
              </div>
            </div>
          ))}
        </div>

        {/* Threshold allocation info */}
        {isPercentage && businesses.length > 1 && isAboveThreshold && (
          <div className="mt-4 p-3 rounded-lg bg-primary-50 border border-primary-200 text-sm">
            <strong className="text-primary-700">Phân bổ mức trừ {threshold2026}:</strong>
            <p className="text-primary-700 mt-1">
              Theo NĐ 68/2026 Điều 4.3, mức trừ được áp dụng theo phương án có lợi nhất: trừ vào ngành có tỷ lệ cao nhất trước,
              phần chưa trừ hết trừ tiếp vào ngành khác; tổng mức trừ không quá {threshold2026}/năm.
            </p>
            <p className="text-primary-700 mt-1">
              Ngưỡng đã trừ: {formatCurrency(result.summary.thresholdUsed)} / {formatCurrency(threshold)}
            </p>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="card">
        <h3 className="font-semibold text-primary-700 mb-4">
          Kết quả tính thuế năm {year}
          {year >= 2026 && <span className="text-sm font-normal text-primary-400 ml-2">({getTaxMethodLabel(effectiveMethod, year)})</span>}
        </h3>

        {/* Business results */}
        <div className="space-y-3 mb-6">
          {result.businesses.map((b, index) => (
            <div
              key={b.id}
              className={`p-4 rounded-xl border ${
                b.isAboveThreshold
                  ? 'bg-seal/5 border-seal/30'
                  : 'bg-rise/5 border-rise/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-medium text-primary-700">
                  {b.name || `Hoạt động #${index + 1}`} ({BUSINESS_CATEGORY_LABELS[b.category]})
                </span>
                <span className={`font-bold whitespace-nowrap ${b.isAboveThreshold ? 'text-seal' : 'text-rise'}`}>
                  {b.isAboveThreshold ? formatCurrency(b.totalTax) : 'Không thuế'}
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm mb-3">
                <div>
                  <span className="text-primary-400">Doanh thu năm:</span>
                  <div className="font-medium">{formatCurrency(b.annualRevenue)}</div>
                </div>
                <div>
                  <span className="text-primary-400">Chi phí năm:</span>
                  <div className="font-medium">{formatCurrency(b.annualExpenses)}</div>
                </div>
                {b.isAboveThreshold && (
                  <div>
                    <span className="text-primary-400">
                      {year === 2025
                        ? 'DT tính thuế:'
                        : effectiveMethod === 'income' ? 'Thu nhập tính thuế:' : 'DT tính thuế (sau trừ ngưỡng):'}
                    </span>
                    <div className="font-medium">{formatCurrency(b.taxableIncome)}</div>
                  </div>
                )}
                <div>
                  <span className="text-primary-400">Thuế TNCN:</span>
                  <div className="font-medium">{formatCurrency(b.pitAmount)} ({formatRate(b.taxRate / 100)})</div>
                  {b.pitReduction > 0 && (
                    <div className="text-xs text-primary-400">đã giảm 30%: −{formatCurrency(b.pitReduction)}</div>
                  )}
                </div>
                <div>
                  <span className="text-primary-400">Thuế GTGT:</span>
                  <div className="font-medium">{formatCurrency(b.vatAmount)} ({formatRate(b.vatRate / 100)})</div>
                </div>
                <div>
                  <span className="text-primary-400">Thu nhập ròng:</span>
                  <div className="font-medium text-rise">{formatCurrency(b.netIncome)}</div>
                </div>
              </div>

              {b.isAboveThreshold && isPercentage && b.thresholdDeduction > 0 && (
                <div className="text-xs text-primary-700 mb-2">
                  Ngưỡng được trừ: {formatCurrency(b.thresholdDeduction)}
                </div>
              )}

              <div className={`text-sm p-2 rounded-lg ${
                b.isAboveThreshold ? 'bg-seal/10 text-seal' : 'bg-rise/10 text-rise'
              }`}>
                {b.recommendation}
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-primary-50 rounded-xl p-5 border border-line">
          <h4 className="font-semibold text-primary-700 mb-4">Tổng kết năm {year}</h4>
          <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-primary-400">Tổng doanh thu</div>
              <div className="text-xl font-bold text-primary-700">
                {formatCurrency(result.summary.totalAnnualRevenue)}
              </div>
            </div>
            <div>
              <div className="text-sm text-primary-400">Tổng chi phí</div>
              <div className="text-xl font-bold text-primary-600">
                {formatCurrency(result.summary.totalAnnualExpenses)}
              </div>
            </div>
            <div>
              <div className="text-sm text-primary-400">Thuế TNCN</div>
              <div className="text-xl font-bold text-primary-600">
                {formatCurrency(result.summary.totalPIT)}
              </div>
              {reductionRate > 0 && result.summary.totalPITReduction > 0 && (
                <div className="text-xs text-primary-400">
                  Đã giảm {formatRate(reductionRate)} (NĐ 398/2026/NĐ-CP): −{formatCurrency(result.summary.totalPITReduction)}
                </div>
              )}
            </div>
            <div>
              <div className="text-sm text-primary-400">Thuế GTGT</div>
              <div className="text-xl font-bold text-rise">
                {formatCurrency(result.summary.totalVAT)}
              </div>
            </div>
            <div>
              <div className="text-sm text-primary-400">Tổng thuế</div>
              <div className="text-xl font-bold text-seal">
                {formatCurrency(result.summary.totalTax)}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-line grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-primary-400">Trạng thái</div>
              <div className={`text-lg font-semibold ${isAboveThreshold ? 'text-seal' : 'text-rise'}`}>
                {isAboveThreshold ? 'Trên ngưỡng - Phải nộp thuế' : 'Không vượt ngưỡng - Không nộp thuế'}
              </div>
            </div>
            <div>
              <div className="text-sm text-primary-400">Thu nhập ròng</div>
              <div className="text-lg font-bold text-rise">
                {formatCurrency(result.summary.totalNetIncome)}
              </div>
            </div>
            {isPercentage && isAboveThreshold && (
              <div>
                <div className="text-sm text-primary-400">Ngưỡng đã trừ</div>
                <div className="text-lg font-semibold text-primary-700">
                  {formatCurrency(result.summary.thresholdUsed)}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* So sánh phương pháp */}
      {year >= 2026 && methodComparison && isAboveThreshold && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-primary-700">So sánh phương pháp tính thuế {year}</h3>
            <button
              onClick={() => setShowMethodComparison(!showMethodComparison)}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              {showMethodComparison ? 'Ẩn' : 'Hiện'}
            </button>
          </div>

          {showMethodComparison && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className={`p-4 rounded-xl border ${
                  methodComparison.recommendedMethod === 'khoan'
                    ? 'bg-rise/5 border-rise/30'
                    : 'bg-primary-50 border-line'
                }`}>
                  <h4 className="font-medium text-primary-600 mb-3 flex items-center gap-2">
                    Tỷ lệ % trên doanh thu
                    {methodComparison.recommendedMethod === 'khoan' && (
                      <span className="text-xs bg-rise text-white px-2 py-0.5 rounded">Có lợi hơn</span>
                    )}
                  </h4>
                  {methodComparison.khoanResult ? (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-primary-400">Thuế TNCN:</span>
                        <span className="font-medium">{formatCurrency(methodComparison.khoanResult.summary.totalPIT)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-primary-400">Thuế GTGT:</span>
                        <span className="font-medium">{formatCurrency(methodComparison.khoanResult.summary.totalVAT)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="text-primary-600 font-medium">Tổng thuế:</span>
                        <span className="font-bold text-seal">
                          {formatCurrency(methodComparison.khoanResult.summary.totalTax)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-primary-400">
                      Không áp dụng: doanh thu năm trên {maxPercentage}.
                    </p>
                  )}
                </div>

                <div className={`p-4 rounded-xl border ${
                  methodComparison.recommendedMethod === 'income'
                    ? 'bg-rise/5 border-rise/30'
                    : 'bg-primary-50 border-line'
                }`}>
                  <h4 className="font-medium text-primary-600 mb-3 flex items-center gap-2">
                    Phương pháp thu nhập
                    {methodComparison.recommendedMethod === 'income' && (
                      <span className="text-xs bg-rise text-white px-2 py-0.5 rounded">
                        {methodComparison.khoanResult ? 'Có lợi hơn' : 'Bắt buộc'}
                      </span>
                    )}
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-primary-400">Thuế TNCN:</span>
                      <span className="font-medium">{formatCurrency(methodComparison.incomeResult.summary.totalPIT)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-primary-400">Thuế GTGT:</span>
                      <span className="font-medium">{formatCurrency(methodComparison.incomeResult.summary.totalVAT)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="text-primary-600 font-medium">Tổng thuế:</span>
                      <span className="font-bold text-seal">
                        {formatCurrency(methodComparison.incomeResult.summary.totalTax)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-primary-50 border border-primary-200">
                <div className="font-medium text-primary-700">{methodComparison.explanation}</div>
                {methodComparison.savings > 0 && (
                  <div className="text-sm text-primary-700 mt-1">
                    Chênh lệch: {formatCurrency(methodComparison.savings)}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <BusinessYearCompare
        data={yearly.map(({ year: y, summary }) => ({
          year: y,
          pitBeforeReduction: summary.totalPITBeforeReduction,
          pitReduction: summary.totalPITReduction,
          vat: summary.totalVAT,
          total: summary.totalTax,
        }))}
        missingExpenseYears={missingExpenseYears}
        note={`Năm 2025 là thuế khoán trên toàn bộ doanh thu.${
          forcedYears.length ? ` Năm ${forcedYears.join(', ')}: doanh thu vượt mức được chọn tỷ lệ % nên tính theo phương pháp thu nhập.` : ''
        }${
          taxMethod === 'khoan' && result.summary.totalAnnualRevenue > getPercentageMethodMaxRevenue(2026)
            ? ' Cột 2026 tính theo tỷ lệ %: chỉ đúng nếu đã chọn tỷ lệ % từ đầu năm 2026.'
            : ''
        }`}
      />

      {/* Info section */}
      <div className="card bg-primary-50 border border-primary-200">
        <h3 className="font-semibold text-primary-700 mb-3">
          Lưu ý về thuế hộ kinh doanh
        </h3>
        <ul className="space-y-2 text-sm text-primary-700">
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>BHXH của chủ hộ:</strong> doanh thu trên 1 tỷ/năm phải đóng BHXH bắt buộc 25% mức thu nhập tự chọn, thấp nhất {formatCurrency(getOwnerSocialInsuranceAnnual(2027) / 12)}/tháng theo lương cơ sở từ 01/7/2026 (Luật BHXH 41/2024/QH15, CV 2220/BHXH-QLT). Khoản này không nằm trong số thuế ở trên.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Ngưỡng:</strong> {formatCurrency(getRevenueThreshold(2026))}/năm (trước đây {formatCurrency(getRevenueThreshold(2025))}), xét trên tổng doanh thu mọi hoạt động, kể cả doanh thu bán trên sàn TMĐT đã được khấu trừ thay. Cả năm không vượt ngưỡng thì được hoàn hoặc bù trừ số thuế đã khấu trừ, đã nộp (NĐ 68/2026 Điều 12).
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Tỷ lệ % trên doanh thu:</strong> TNCN = (Doanh thu − {threshold2026}) × tỷ lệ ngành; chỉ được chọn khi doanh thu năm không quá {maxPercentage}{year === 2026 && ' (đã chọn từ đầu năm 2026 thì giữ đến hết năm dù thực tế vượt)'}. Không cần chứng từ chi phí.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Phương pháp thu nhập:</strong> TNCN = (Doanh thu − Chi phí) × {INCOME_TAX_BRACKETS_2026.map((b) => formatRate(b.rate)).join('/')}; bắt buộc {year === 2026 ? `với hộ thuộc diện doanh thu trên ${maxPercentage} ngay từ đầu năm` : `khi doanh thu năm trên ${maxPercentage}`}; áp dụng ổn định 2 năm liên tục (NĐ 68/2026 Điều 4.5.d).
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Thuế GTGT:</strong> Tính trên toàn bộ doanh thu khi vượt ngưỡng (không trừ {threshold2026}). Đến hết 31/12/2026 giảm 20% tỷ lệ % tính GTGT (NQ 204/2025/QH15, NĐ 174/2025/NĐ-CP; trừ viễn thông, tài chính, ngân hàng, chứng khoán, bảo hiểm, bất động sản, kim loại, khai khoáng, hàng chịu thuế TTĐB). Công cụ tự giảm cho mọi nhóm ngành, trừ nhóm hoạt động kinh doanh khác.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Thay đổi từ 2027:</strong> ngưỡng được chọn tỷ lệ % tăng từ 3 lên 10 tỷ (Luật 33/2026/QH16); giảm 30% thuế TNCN còn áp dụng đến hết kỳ 2027 (NĐ 398/2026/NĐ-CP); thuế GTGT hết giảm 20% từ 01/01/2027; miễn TNCN thu nhập từ suất ăn cho trường học, cơ sở khám chữa bệnh.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Kê khai:</strong> Doanh thu năm đến 50 tỷ khai GTGT, TNCN theo quý, hạn ngày cuối cùng của tháng đầu quý sau (30/4, 31/7, 31/10, 31/01); trên 50 tỷ khai theo tháng, hạn ngày 20 tháng sau; quyết toán TNCN phương pháp thu nhập chậm nhất 31/3 năm sau (Mẫu 02/CNKD-TNCN-QTT).
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 mt-0.5">•</span>
            <span>
              <strong>Grab, Be, shipper:</strong> Thuộc nhóm &quot;Sản xuất, vận tải&quot; – TNCN {formatRate(PIT_RATES.production)} trên phần doanh thu vượt {threshold2026}; GTGT {formatRate(getDirectVatRate('production', year))} trên toàn bộ doanh thu.
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default HouseholdBusinessTaxCalculator;
