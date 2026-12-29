'use client';

import { useState, useMemo } from 'react';
import {
  calculateMultiSourceTax,
  createIncomeSource,
  getIncomeSourceOptions,
  formatPercent,
  INCOME_SOURCE_LABELS,
  INCOME_SOURCE_DESCRIPTIONS,
  type IncomeSourceType,
  type IncomeSource,
  type MultiSourceResult,
} from '@/lib/multiSourceIncomeCalculator';
import { formatCurrency, getVoluntaryPensionCap } from '@/lib/taxCalculator';
import { MultiSourceIncomeTabState } from '@/lib/snapshotTypes';

interface MultiSourceIncomeProps {
  tabState: MultiSourceIncomeTabState;
  onTabStateChange: (state: MultiSourceIncomeTabState) => void;
}

const FREQUENCY_LABELS = {
  monthly: 'Hàng tháng',
  yearly: 'Hàng năm',
  one_time: 'Một lần',
};

export function MultiSourceIncome({ tabState, onTabStateChange }: MultiSourceIncomeProps) {
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);

  // Income source options
  const sourceOptions = useMemo(() => getIncomeSourceOptions(), []);

  // Calculate results
  const result = useMemo((): MultiSourceResult => {
    return calculateMultiSourceTax({
      incomeSources: tabState.incomeSources,
      dependents: tabState.dependents,
      hasInsurance: tabState.hasInsurance,
      pensionContribution: tabState.pensionContribution,
      charitableContribution: tabState.charitableContribution,
      taxYear: tabState.taxYear,
      isSecondHalf2026: tabState.isSecondHalf2026,
    });
  }, [tabState]);

  // Trần hưu trí tự nguyện + BH nhân thọ theo năm thuế (3tr/tháng từ kỳ 2026)
  const pensionCapYearly = getVoluntaryPensionCap(new Date(tabState.taxYear, 11, 31)) * 12;

  // Không memo: mọi thao tác phải dựa trên tabState mới nhất (tránh ghi đè NPT, năm thuế...)
  const updateField = <K extends keyof MultiSourceIncomeTabState>(
    field: K,
    value: MultiSourceIncomeTabState[K]
  ) => {
    onTabStateChange({ ...tabState, [field]: value });
  };

  // Add new income source
  const addSource = (type: IncomeSourceType) => {
    const newSource = createIncomeSource(type);
    updateField('incomeSources', [...tabState.incomeSources, newSource]);
    setExpandedSourceId(newSource.id);
  };

  // Update an income source
  const updateSource = (id: string, updates: Partial<IncomeSource>) => {
    const updatedSources = tabState.incomeSources.map(source =>
      source.id === id ? { ...source, ...updates } : source
    );
    updateField('incomeSources', updatedSources);
  };

  // Remove an income source
  const removeSource = (id: string) => {
    const updatedSources = tabState.incomeSources.filter(source => source.id !== id);
    updateField('incomeSources', updatedSources);
    if (expandedSourceId === id) {
      setExpandedSourceId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
        <h2 className="text-lg font-semibold text-primary-700 mb-2">
          Tổng hợp thu nhập từ nhiều nguồn
        </h2>
        <p className="text-sm text-primary-500">
          Thêm các nguồn thu nhập để tính tổng thuế TNCN phải nộp trong năm.
        </p>
      </div>

      {/* General Settings */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
        <h3 className="text-md font-medium text-primary-700 mb-4">
          Thông tin chung
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Dependents */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-2">
              Số người phụ thuộc
            </label>
            <input
              type="number"
              min="0"
              max="20"
              value={tabState.dependents}
              onChange={(e) => updateField('dependents', Math.max(0, Math.min(20, parseInt(e.target.value) || 0)))}
              className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
            />
          </div>

          {/* Tax Year */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-2">
              Năm thuế
            </label>
            <div className="flex gap-2">
              {([2025, 2026, 2027] as const).map((y) => (
                <button
                  key={y}
                  onClick={() => updateField('taxYear', y)}
                  aria-pressed={tabState.taxYear === y}
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors
                    ${tabState.taxYear === y
                      ? 'bg-primary-600 text-white'
                      : 'bg-primary-50 text-primary-600'
                    }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* Insurance */}
          <div className="sm:col-span-2">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={tabState.hasInsurance}
                onChange={(e) => updateField('hasInsurance', e.target.checked)}
                className="w-4 h-4 rounded border-line"
              />
              <span className="text-sm text-primary-600">
                Có đóng BHXH, BHYT, BHTN bắt buộc (10,5% lương, được trừ trước khi tính thuế)
              </span>
            </label>
          </div>

          {/* Pension Contribution */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-2">
              Hưu trí tự nguyện, BH nhân thọ (VND/năm)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={tabState.pensionContribution === 0 ? '' : tabState.pensionContribution.toLocaleString('vi-VN')}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                updateField('pensionContribution', value ? parseInt(value, 10) : 0);
              }}
              placeholder="0"
              className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
            />
            <p className="mt-1 text-xs text-primary-400">
              Được trừ tối đa {formatCurrency(pensionCapYearly)}/năm (tính chung cả phần công ty đóng)
            </p>
          </div>

          {/* Charitable Contribution */}
          <div>
            <label className="block text-sm font-medium text-primary-600 mb-2">
              Từ thiện (VND/năm)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={tabState.charitableContribution === 0 ? '' : tabState.charitableContribution.toLocaleString('vi-VN')}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                updateField('charitableContribution', value ? parseInt(value, 10) : 0);
              }}
              placeholder="0"
              className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Income Sources */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-md font-medium text-primary-700">
            Các nguồn thu nhập ({tabState.incomeSources.length})
          </h3>
        </div>

        {/* Add Source Dropdown */}
        <div className="mb-4">
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) {
                addSource(e.target.value as IncomeSourceType);
                e.target.value = '';
              }
            }}
            className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
          >
            <option value="">+ Thêm nguồn thu nhập...</option>
            {sourceOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Source List */}
        {tabState.incomeSources.length === 0 ? (
          <div className="text-center py-8 text-primary-400">
            Chưa có nguồn thu nhập nào. Chọn loại thu nhập ở trên để thêm.
          </div>
        ) : (
          <div className="space-y-3">
            {tabState.incomeSources.map((source) => {
              const sourceResult = result.sourceResults.find(r => r.source.id === source.id);
              const isExpanded = expandedSourceId === source.id;

              return (
                <div
                  key={source.id}
                  className="border border-line rounded-lg overflow-hidden"
                >
                  {/* Header */}
                  <div
                    className="flex items-center justify-between gap-3 p-3 bg-primary-50 cursor-pointer"
                    onClick={() => setExpandedSourceId(isExpanded ? null : source.id)}
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-primary-700">
                        {INCOME_SOURCE_LABELS[source.type]}
                      </div>
                      <div className="text-sm text-primary-400">
                        {source.amount > 0
                          ? `${formatCurrency(source.amount)} / ${FREQUENCY_LABELS[source.frequency]}`
                          : 'Chưa nhập số tiền'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {sourceResult && sourceResult.taxAmount > 0 && (
                        <span className="text-sm font-medium text-seal">
                          Thuế: {formatCurrency(sourceResult.taxAmount)}
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSource(source.id);
                        }}
                        className="p-1 text-primary-400 hover:text-seal transition-colors"
                        title="Xóa"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="p-4 space-y-4 border-t border-line">
                      <p className="text-xs text-primary-400">{INCOME_SOURCE_DESCRIPTIONS[source.type]}</p>

                      {/* Amount */}
                      <div>
                        <label className="block text-sm font-medium text-primary-600 mb-2">
                          Số tiền (VND)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={source.amount === 0 ? '' : source.amount.toLocaleString('vi-VN')}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, '');
                            updateSource(source.id, { amount: value ? parseInt(value, 10) : 0 });
                          }}
                          placeholder="Nhập số tiền..."
                          className="w-full rounded-lg border border-line bg-white text-primary-700 px-3 py-2"
                        />
                      </div>

                      {/* Frequency */}
                      <div>
                        <label className="block text-sm font-medium text-primary-600 mb-2">
                          Tần suất
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['monthly', 'yearly', 'one_time'] as const).map((freq) => (
                            <button
                              key={freq}
                              onClick={() => updateSource(source.id, { frequency: freq })}
                              className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors
                                ${source.frequency === freq
                                  ? 'bg-primary-600 text-white'
                                  : 'bg-primary-50 text-primary-600'
                                }`}
                            >
                              {FREQUENCY_LABELS[freq]}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Type-specific options */}
                      {source.type === 'freelance' && (
                        <label className="flex items-center gap-3 p-3 bg-seal/5 rounded-lg">
                          <input
                            type="checkbox"
                            checked={source.isBusiness || false}
                            onChange={(e) => updateSource(source.id, { isBusiness: e.target.checked })}
                            className="w-4 h-4 rounded border-line"
                          />
                          <span className="text-sm text-primary-600">
                            Có đăng ký kinh doanh (hộ, cá nhân kinh doanh): tính thuế theo doanh thu năm. Bỏ chọn nếu là thù lao dịch vụ không đăng ký kinh doanh (tính như tiền công)
                          </span>
                        </label>
                      )}

                      {source.type === 'inheritance' && (
                        <label className="flex items-center gap-3 p-3 bg-seal/5 rounded-lg">
                          <input
                            type="checkbox"
                            checked={source.isFromFamily || false}
                            onChange={(e) => updateSource(source.id, { isFromFamily: e.target.checked })}
                            className="w-4 h-4 rounded border-line"
                          />
                          <span className="text-sm text-primary-600">
                            Là bất động sản nhận từ vợ/chồng, cha mẹ (kể cả cha mẹ nuôi, cha mẹ vợ/chồng), con, ông bà, cháu, anh chị em ruột - được miễn thuế
                          </span>
                        </label>
                      )}

                      {source.type === 'interest' && (
                        <label className="flex items-center gap-3 p-3 bg-rise/5 rounded-lg">
                          <input
                            type="checkbox"
                            checked={source.isGovBond || false}
                            onChange={(e) => updateSource(source.id, { isGovBond: e.target.checked })}
                            className="w-4 h-4 rounded border-line"
                          />
                          <span className="text-sm text-primary-600">
                            Lãi tiền gửi tại tổ chức tín dụng, trái phiếu Chính phủ, trái phiếu chính quyền địa phương hoặc hợp đồng BH nhân thọ - được miễn thuế. Bỏ chọn nếu là lãi cho vay, trái phiếu doanh nghiệp (5%)
                          </span>
                        </label>
                      )}

                      {/* Tax Info */}
                      {sourceResult && (
                        <div className="p-3 bg-primary-50 rounded-lg">
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-primary-400">Thu nhập năm:</span>
                              <span className="ml-2 font-medium">{formatCurrency(sourceResult.annualAmount)}</span>
                            </div>
                            <div>
                              <span className="text-primary-400">Cách tính:</span>
                              <span className="ml-2 font-medium">{sourceResult.method}</span>
                            </div>
                            <div>
                              <span className="text-primary-400">Thuế phải nộp:</span>
                              <span className="ml-2 font-medium text-seal">{formatCurrency(sourceResult.taxAmount)}</span>
                            </div>
                            <div>
                              <span className="text-primary-400">Thực nhận:</span>
                              <span className="ml-2 font-medium text-rise">
                                {formatCurrency(sourceResult.annualAmount - sourceResult.insuranceAmount - sourceResult.taxAmount)}
                              </span>
                            </div>
                          </div>
                          {sourceResult.notes.length > 0 && (
                            <ul className="mt-2 text-xs text-primary-400">
                              {sourceResult.notes.map((note, idx) => (
                                <li key={idx}>• {note}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Results Summary */}
      {tabState.incomeSources.length > 0 && (
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-line">
          <h3 className="text-lg font-semibold text-primary-700 mb-4">
            Tổng hợp thuế năm {tabState.taxYear}
          </h3>

          <div className="space-y-3">
            {/* Total Gross Income */}
            <div className="flex items-center justify-between py-2 border-b border-line">
              <span className="text-primary-500">Tổng thu nhập:</span>
              <span className="font-medium text-primary-700">
                {formatCurrency(result.totalGrossIncome)}
              </span>
            </div>

            {/* Category Breakdown */}
            <div className="py-2 border-b border-line">
              <div className="text-sm text-primary-400 mb-2">Phân loại:</div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {result.categoryBreakdown.salary.gross > 0 && (
                  <div className="flex justify-between">
                    <span>Lương, tiền công:</span>
                    <span>{formatCurrency(result.categoryBreakdown.salary.gross)}</span>
                  </div>
                )}
                {result.categoryBreakdown.investment.gross > 0 && (
                  <div className="flex justify-between">
                    <span>Đầu tư:</span>
                    <span>{formatCurrency(result.categoryBreakdown.investment.gross)}</span>
                  </div>
                )}
                {result.categoryBreakdown.business.gross > 0 && (
                  <div className="flex justify-between">
                    <span>Kinh doanh:</span>
                    <span>{formatCurrency(result.categoryBreakdown.business.gross)}</span>
                  </div>
                )}
                {result.categoryBreakdown.other.gross > 0 && (
                  <div className="flex justify-between">
                    <span>Khác:</span>
                    <span>{formatCurrency(result.categoryBreakdown.other.gross)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Insurance */}
            {result.totalInsurance > 0 && (
              <div className="flex items-center justify-between py-2 border-b border-line">
                <span className="text-primary-500">BH bắt buộc (người lao động):</span>
                <span className="font-medium text-primary-700">
                  {formatCurrency(result.totalInsurance)}
                </span>
              </div>
            )}

            {/* Total Tax */}
            <div className="flex items-center justify-between py-2 border-b border-line">
              <span className="font-medium text-primary-600">Tổng thuế TNCN:</span>
              <span className="text-xl font-bold text-seal">
                {formatCurrency(result.totalTax)}
              </span>
            </div>

            {/* Tax Breakdown */}
            {result.progressiveTax > 0 && result.flatTax > 0 && (
              <div className="flex items-center justify-between py-2 border-b border-line text-sm">
                <div className="text-primary-400">
                  <div>Thuế lũy tiến (tiền lương, tiền công): {formatCurrency(result.progressiveTax)}</div>
                  <div>Thuế khác: {formatCurrency(result.flatTax)}</div>
                </div>
              </div>
            )}

            {/* Effective Rate */}
            <div className="flex items-center justify-between py-2 border-b border-line">
              <span className="text-primary-500">Thuế suất hiệu quả:</span>
              <span className="font-medium text-primary-700">
                {formatPercent(result.overallEffectiveRate)}
              </span>
            </div>

            {/* Net Income */}
            <div className="flex items-center justify-between py-3 bg-rise/5 rounded-lg px-3">
              <span className="font-medium text-primary-600">Thu nhập thực nhận:</span>
              <span className="text-2xl font-bold text-rise">
                {formatCurrency(result.totalNetIncome)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Optimization Tips */}
      {result.optimizationTips.length > 0 && (
        <div className="bg-primary-50 rounded-xl p-4 sm:p-6 border border-primary-200">
          <h3 className="text-md font-medium text-primary-700 mb-3">
            Gợi ý tối ưu thuế
          </h3>
          <ul className="space-y-2">
            {result.optimizationTips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-primary-700">
                <span className="mt-0.5">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Legal Reference */}
      <div className="bg-primary-50 rounded-xl p-4 text-xs text-primary-400">
        <p className="font-medium mb-2">Căn cứ pháp lý:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Luật Thuế TNCN số 109/2025/QH15 (sửa đổi bởi Luật 09/2026/QH16)</li>
          <li>Nghị định 253/2026/NĐ-CP, Thông tư 87/2026/TT-BTC hướng dẫn Luật Thuế TNCN</li>
          <li>Nghị định 68/2026/NĐ-CP (sửa đổi bởi Nghị định 141/2026/NĐ-CP): hộ, cá nhân kinh doanh doanh thu đến 1 tỷ/năm không nộp thuế</li>
          <li>Năm 2025: Luật Thuế TNCN 2007 (sửa đổi 2012, 2014), Nghị quyết 954/2020/UBTVQH14</li>
        </ul>
      </div>
    </div>
  );
}

export default MultiSourceIncome;
