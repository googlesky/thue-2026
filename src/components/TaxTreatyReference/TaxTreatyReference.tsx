'use client';

import { useState, useMemo } from 'react';
import {
  getTreatyCountries,
  getTreaty,
  check183DayRule,
  calculateWithholdingWithTreaty,
  getRequiredDocuments,
  formatCurrency,
} from '@/lib/taxTreatyData';
import { getPerTransactionThreshold } from '@/lib/taxCalculator';
import { TaxTreatyTabState } from '@/lib/snapshotTypes';

interface TaxTreatyReferenceProps {
  tabState: TaxTreatyTabState;
  onTabStateChange: (state: TaxTreatyTabState) => void;
}

const INCOME_TYPE_LABELS = {
  dividends: 'Cổ tức',
  interest: 'Lãi',
  royalties: 'Bản quyền',
};

export function TaxTreatyReference({ tabState, onTabStateChange }: TaxTreatyReferenceProps) {
  // Country list
  const countries = useMemo(() => getTreatyCountries(), []);

  // Selected treaty
  const treaty = useMemo(() => {
    return tabState.selectedCountry ? getTreaty(tabState.selectedCountry) : null;
  }, [tabState.selectedCountry]);
  // Hiệp định đã ký nhưng chưa có hiệu lực (VD Hoa Kỳ): không áp dụng ưu đãi
  const isActive = treaty?.status === 'active';

  // 183-day check
  const dayCheck = useMemo(() => {
    if (!tabState.selectedCountry || tabState.daysInVietnam === 0) return null;
    return check183DayRule(tabState.selectedCountry, tabState.daysInVietnam);
  }, [tabState.selectedCountry, tabState.daysInVietnam]);

  // Withholding calculation
  const withholdingCalc = useMemo(() => {
    if (!tabState.selectedCountry || tabState.incomeAmount === 0) return null;
    return calculateWithholdingWithTreaty(
      tabState.selectedCountry,
      tabState.incomeType,
      tabState.incomeAmount,
      tabState.isQualifiedDividend
    );
  }, [tabState.selectedCountry, tabState.incomeType, tabState.incomeAmount, tabState.isQualifiedDividend]);

  // Required documents
  const requiredDocs = useMemo(() => {
    if (!tabState.selectedCountry) return [];
    return getRequiredDocuments(tabState.selectedCountry);
  }, [tabState.selectedCountry]);

  // Update single field
  const updateField = <K extends keyof TaxTreatyTabState>(
    field: K,
    value: TaxTreatyTabState[K]
  ) => {
    onTabStateChange({ ...tabState, [field]: value });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
        <h2 className="text-lg font-semibold text-primary-700 mb-2">
          Hiệp định tránh đánh thuế hai lần
        </h2>
        <p className="text-sm text-primary-500">
          Tra cứu {countries.length} nước có nhiều người Việt làm việc. Việt Nam còn hiệp định với nhiều nước khác chưa có trong danh sách này.
        </p>
      </div>

      {/* Country Selection */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
        <h3 className="text-md font-medium text-primary-700 mb-4">
          Chọn quốc gia
        </h3>

        <select
          value={tabState.selectedCountry}
          onChange={(e) => updateField('selectedCountry', e.target.value)}
          className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
        >
          <option value="">-- Chọn quốc gia --</option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name} ({country.nameEn}){country.pending ? ' — chưa có hiệu lực' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Treaty Details */}
      {treaty && (
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
          <h3 className="text-md font-medium text-primary-700 mb-4">
            Hiệp định với {treaty.countryName}
          </h3>

          <div className="space-y-4">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-primary-400">Ngày ký:</span>
                <span className="ml-2 font-medium">{formatDate(treaty.signDate)}</span>
              </div>
              <div>
                <span className="text-primary-400">Có hiệu lực:</span>
                <span className="ml-2 font-medium">{isActive ? formatDate(treaty.effectiveDate) : 'Chưa'}</span>
              </div>
              <div>
                <span className="text-primary-400">Trạng thái:</span>
                <span className={`ml-2 font-medium ${isActive ? 'text-rise' : 'text-primary-700'}`}>
                  {isActive ? 'Đang hiệu lực' : 'Chưa có hiệu lực'}
                </span>
              </div>
              <div>
                <span className="text-primary-400">Phương pháp:</span>
                <span className="ml-2 font-medium">
                  {treaty.method === 'credit' ? 'Khấu trừ thuế' : 'Miễn thuế'}
                </span>
              </div>
            </div>

            {!isActive && (
              <div className="mt-4 p-3 bg-seal/5 rounded-lg border border-seal/20 text-sm text-primary-700">
                Hiệp định đã ký ngày {formatDate(treaty.signDate)} nhưng chưa có hiệu lực: áp dụng thuế suất trong nước, chưa được hưởng ưu đãi hiệp định (kể cả quy tắc 183 ngày).
              </div>
            )}

            {/* Tax Rates Table */}
            {isActive && (
            <div className="mt-4">
              <h4 className="text-sm font-medium text-primary-600 mb-2">
                Thuế suất tối đa theo hiệp định
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-primary-50">
                      <th className="text-left py-2 px-3 font-medium">Loại thu nhập</th>
                      <th className="text-center py-2 px-3 font-medium">Thuế suất VN</th>
                      <th className="text-center py-2 px-3 font-medium">Theo hiệp định</th>
                      <th className="text-left py-2 px-3 font-medium">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr>
                      <td className="py-2 px-3">Cổ tức</td>
                      <td className="py-2 px-3 text-center">5%</td>
                      <td className="py-2 px-3 text-center font-medium text-primary-600">
                        {treaty.rates.dividends.qualified
                          ? `${treaty.rates.dividends.qualified}% - ${treaty.rates.dividends.standard.toLocaleString('vi-VN')}%`
                          : `${treaty.rates.dividends.standard.toLocaleString('vi-VN')}%`
                        }
                      </td>
                      <td className="py-2 px-3 text-xs text-primary-400">
                        {treaty.rates.dividends.note || (treaty.rates.dividends.qualified
                          ? `${treaty.rates.dividends.qualified}% nếu góp ≥ ${treaty.rates.dividends.qualifiedThreshold}%`
                          : ''
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3">Lãi cho vay</td>
                      <td className="py-2 px-3 text-center">5%</td>
                      <td className="py-2 px-3 text-center font-medium text-primary-600">
                        {treaty.rates.interest.standard}%
                      </td>
                      <td className="py-2 px-3 text-xs text-primary-400">
                        {treaty.rates.interest.note || 'Lãi tiền gửi TCTD, trái phiếu Chính phủ: miễn thuế trong nước'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3">Bản quyền</td>
                      <td className="py-2 px-3 text-center">5%*</td>
                      <td className="py-2 px-3 text-center font-medium text-primary-600">
                        {treaty.rates.royalties.standard}%
                      </td>
                      <td className="py-2 px-3 text-xs text-primary-400">
                        {treaty.rates.royalties.note || ''}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-primary-400 mt-2">
                * Thuế trong nước tính trên phần vượt {getPerTransactionThreshold().toLocaleString('vi-VN')} đồng mỗi hợp đồng (Luật 109/2025/QH15 Điều 25). Việt Nam thu theo mức thấp hơn giữa thuế trong nước và mức trần hiệp định.
              </p>
            </div>
            )}

            {/* Special Provisions */}
            {isActive && treaty.specialProvisions && treaty.specialProvisions.length > 0 && (
              <div className="mt-4 p-3 bg-primary-50 rounded-lg">
                <h4 className="text-sm font-medium text-primary-700 mb-2">
                  Điều khoản đặc biệt
                </h4>
                <ul className="text-sm text-primary-700 space-y-1">
                  {treaty.specialProvisions.map((provision, idx) => (
                    <li key={idx}>• {provision}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 183-Day Rule Calculator */}
      {treaty && isActive && (
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
          <h3 className="text-md font-medium text-primary-700 mb-4">
            Kiểm tra quy tắc 183 ngày
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-primary-600 mb-2">
                Số ngày có mặt tại Việt Nam
              </label>
              <input
                type="number"
                min="0"
                max="366"
                value={tabState.daysInVietnam === 0 ? '' : tabState.daysInVietnam}
                onChange={(e) => updateField('daysInVietnam', parseInt(e.target.value) || 0)}
                placeholder="Nhập số ngày..."
                className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
              />
            </div>

            {dayCheck && (
              <div className={`p-4 rounded-lg ${dayCheck.eligible
                ? 'bg-rise/5 border border-rise/30'
                : 'bg-seal/5 border border-seal/30'
              }`}>
                <div className="mb-2">
                  <span className={`font-medium ${dayCheck.eligible
                    ? 'text-rise'
                    : 'text-seal'
                  }`}>
                    {dayCheck.eligible ? 'Có thể được miễn thuế (nếu đủ cả 3 điều kiện)' : 'Phải nộp thuế tại Việt Nam'}
                  </span>
                </div>
                <p className={`text-sm ${dayCheck.eligible
                  ? 'text-rise'
                  : 'text-seal'
                }`}>
                  {dayCheck.explanation}
                </p>
                {dayCheck.eligible && dayCheck.daysRemaining > 0 && (
                  <p className="text-sm text-rise mt-1">
                    Còn có thể ở thêm {dayCheck.daysRemaining} ngày trong kỳ tính thuế.
                  </p>
                )}
              </div>
            )}

            <div className="text-xs text-primary-400">
              <p className="font-medium">Tiền lương chỉ được miễn thuế tại Việt Nam theo hiệp định với {treaty.countryName} khi đồng thời:</p>
              <ul className="mt-1 space-y-1">
                {check183DayRule(treaty.countryCode, tabState.daysInVietnam).conditions.map((c, idx) => (
                  <li key={idx}>• {c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Withholding Tax Calculator */}
      {treaty && isActive && (
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
          <h3 className="text-md font-medium text-primary-700 mb-4">
            Tính thuế khấu trừ theo hiệp định
          </h3>

          <div className="space-y-4">
            {/* Income Type */}
            <div>
              <label className="block text-sm font-medium text-primary-600 mb-2">
                Loại thu nhập
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['dividends', 'interest', 'royalties'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => updateField('incomeType', type)}
                    className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors
                      ${tabState.incomeType === type
                        ? 'bg-primary-600 text-white'
                        : 'bg-primary-50 text-primary-600'
                      }`}
                  >
                    {INCOME_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            {/* Qualified Dividend Option */}
            {tabState.incomeType === 'dividends' && treaty.rates.dividends.qualified && (
              <label className="flex items-center gap-3 p-3 bg-seal/5 rounded-lg">
                <input
                  type="checkbox"
                  checked={tabState.isQualifiedDividend}
                  onChange={(e) => updateField('isQualifiedDividend', e.target.checked)}
                  className="w-4 h-4 rounded border-line"
                />
                <span className="text-sm text-primary-600">
                  Góp vốn ≥ {treaty.rates.dividends.qualifiedThreshold}% (thuế suất ưu đãi {treaty.rates.dividends.qualified}%)
                </span>
              </label>
            )}

            {/* Income Amount */}
            <div>
              <label className="block text-sm font-medium text-primary-600 mb-2">
                Số tiền (VND)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={tabState.incomeAmount === 0 ? '' : tabState.incomeAmount.toLocaleString('vi-VN')}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '');
                  updateField('incomeAmount', value ? parseInt(value, 10) : 0);
                }}
                placeholder="Nhập số tiền..."
                className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
              />
            </div>

            {/* Results */}
            {withholdingCalc && tabState.incomeAmount > 0 && (
              <div className="space-y-3 pt-4 border-t border-line">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-primary-50 rounded-lg">
                    <div className="text-xs text-primary-400 mb-1">Thuế suất VN</div>
                    <div className="font-medium">{(withholdingCalc.domesticRate * 100).toLocaleString("vi-VN")}%</div>
                    <div className="text-sm text-seal">{formatCurrency(withholdingCalc.domesticTax)}</div>
                  </div>
                  <div className="p-3 bg-primary-50 rounded-lg border border-primary-200">
                    <div className="text-xs text-primary-600 mb-1">Theo hiệp định</div>
                    <div className="font-medium text-primary-700">
                      {(withholdingCalc.treatyRate * 100).toLocaleString("vi-VN")}%
                    </div>
                    <div className="text-sm text-primary-600">{formatCurrency(withholdingCalc.treatyTax)}</div>
                  </div>
                </div>

                {withholdingCalc.savings > 0 && (
                  <div className="p-3 bg-rise/5 rounded-lg border border-rise/30">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-rise">
                        Tiết kiệm: {formatCurrency(withholdingCalc.savings)}
                      </span>
                    </div>
                  </div>
                )}

                {withholdingCalc.notes.length > 0 && (
                  <ul className="text-xs text-primary-400 space-y-1">
                    {withholdingCalc.notes.map((note, idx) => (
                      <li key={idx}>• {note}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Required Documents */}
      {treaty && requiredDocs.length > 0 && (
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
          <h3 className="text-md font-medium text-primary-700 mb-4">
            Hồ sơ cần thiết để áp dụng hiệp định
          </h3>

          <ul className="space-y-2">
            {requiredDocs.map((doc, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-primary-500">
                <span className="text-primary-400">•</span>
                <span>{doc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Legal Reference */}
      <div className="bg-primary-50 rounded-xl p-4 text-xs text-primary-400">
        <p className="font-medium mb-2">Lưu ý quan trọng:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Thông tin trên chỉ mang tính tham khảo, không thay thế tư vấn chuyên môn</li>
          <li>Cần kiểm tra văn bản hiệp định gốc để xác định điều kiện áp dụng cụ thể</li>
          <li>Hồ sơ đề nghị miễn, giảm thuế theo hiệp định: TT 89/2026/TT-BTC Điều 76 (mẫu 01/HTQT), nộp cùng hồ sơ khai thuế lần đầu</li>
          <li>Hiệp định đã ký nhưng chưa có hiệu lực (VD Việt Nam – Hoa Kỳ ký 07/7/2015) chưa được áp dụng</li>
          <li>Nguồn: Bộ Tài chính Việt Nam, các hiệp định thuế song phương</li>
        </ul>
      </div>
    </div>
  );
}

/**
 * Format date in Vietnamese style
 */
function formatDate(dateStr: string): string {
  // YYYY-MM-DD → DD/MM/YYYY (không qua Date để tránh lệch múi giờ)
  const [y, m, d] = dateStr.split('-');
  return y && m && d ? `${d}/${m}/${y}` : '—';
}

export default TaxTreatyReference;
