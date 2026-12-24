'use client';

import { useState } from 'react';
import {
  CORPORATE_CATEGORY_LABELS,
  CORPORATE_LINK_LABELS,
  CORPORATE_METHOD_LABELS,
  compareCorporateMethods,
  type CorporateCategory,
  type CorporateLink,
  type CorporateMethod,
} from '@/lib/corporateTaxCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CheckField, CompareTable, Headline, MoneyField, Row, SelectField, TaxCard, dong, options, percent } from './fields';

const YEARS = [2026, 2027, 2028];
const METHODS: CorporateMethod[] = ['income', 'percentage'];
const SHORT_METHOD: Record<CorporateMethod, string> = { income: 'Thu nhập', percentage: 'Tỷ lệ %' };

export function CorporateTax() {
  const [today] = useState(() => new Date());
  const [year, setYear] = useState(() => Math.min(Math.max(today.getFullYear(), 2026), 2028));
  const [revenue, setRevenue] = useState(5_000_000_000);
  const [expenses, setExpenses] = useState(4_000_000_000);
  // null: chưa nhập, coi như bằng doanh thu năm nay
  const [priorRevenue, setPriorRevenue] = useState<number | null>(null);
  const [category, setCategory] = useState<CorporateCategory>('services');
  const [isNew, setIsNew] = useState(false);
  const [costsUndetermined, setCostsUndetermined] = useState(false);
  const [link, setLink] = useState<CorporateLink>('none');
  const [sme, setSme] = useState(false);

  const input = {
    revenue,
    expenses,
    category,
    costsUndetermined,
    link,
    smeExemption: sme,
  };
  // Doanh thu kỳ trước chỉ biết cho kỳ đang chọn; các kỳ khác giả định doanh thu như nhau mọi năm
  const results = YEARS.map((y) =>
    compareCorporateMethods({ ...input, year: y, priorRevenue: y === year && !isNew ? priorRevenue ?? revenue : revenue })
  );
  const current = results[YEARS.indexOf(year)];
  const best = current[current.best] ?? current.income;
  const differs = current.percentage !== null && current.incomeApplies && current.percentage.tax !== current.income.tax;
  const bests = results.map((r) => r[r.best] ?? r.income);

  return (
    <TaxCard
      title="Thuế thu nhập doanh nghiệp"
      intro="Ước tính thuế phải nộp theo hai phương pháp và xem mức thuế đổi thế nào qua các kỳ."
      sources={[
        'Luật Thuế TNDN 67/2025/QH15, sửa đổi bởi Luật 33/2026/QH16.',
        'Nghị định 320/2025/NĐ-CP, Nghị định 141/2026/NĐ-CP.',
        'Giảm 30% kỳ 2026, 2027: Nghị quyết 43/2026/QH16, Nghị định 398/2026/NĐ-CP.',
        'Miễn thuế 3 năm cho doanh nghiệp nhỏ và vừa: Nghị quyết 198/2025/QH15, từ 2027 theo Luật 33/2026/QH16.',
      ]}
      form={
        <>
          <SelectField label="Kỳ tính thuế" value={year} onChange={(v) => setYear(Number(v))}>
            {YEARS.map((y) => <option key={y} value={y}>Năm {y}</option>)}
          </SelectField>
          <MoneyField label="Doanh thu cả năm (đ)" value={revenue} onChange={setRevenue} />
          <MoneyField label="Chi phí được trừ cả năm (đ)" value={expenses} onChange={setExpenses} />
          <SelectField label="Nhóm ngành" value={category} onChange={(v) => setCategory(v as CorporateCategory)}>
            {options(CORPORATE_CATEGORY_LABELS)}
          </SelectField>
          {!isNew && (
            <MoneyField
              label="Doanh thu kỳ trước (đ)"
              value={priorRevenue ?? revenue}
              onChange={setPriorRevenue}
              hint="Các mức 1, 3, 10, 50 tỷ xét theo kỳ này. Kỳ trước dưới 12 tháng: lấy doanh thu chia số tháng, nhân 12."
            />
          )}
          <SelectField label="Công ty mẹ, công ty liên kết" value={link} onChange={(v) => setLink(v as CorporateLink)}>
            {options(CORPORATE_LINK_LABELS)}
          </SelectField>
          <div>
            <CheckField label="Doanh nghiệp mới, chưa có kỳ trước" checked={isNew} onChange={setIsNew} />
            <CheckField label="Không xác định được chi phí" checked={costsUndetermined} onChange={setCostsUndetermined} />
            <CheckField label="Đang trong 3 năm đầu (doanh nghiệp nhỏ và vừa)" checked={sme} onChange={setSme} />
          </div>
        </>
      }
      result={
        <>
          <Headline
            label={`Thuế TNDN phải nộp kỳ ${year}`}
            value={best.tax}
            note={best.exemptReason ?? `Tính ${CORPORATE_METHOD_LABELS[current.best].toLowerCase()}.`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
            {METHODS.map((method) => {
              const r = method === 'income' && !current.incomeApplies ? null : current[method];
              return (
                <section key={method} className="space-y-2 border-t border-line pt-3 min-w-0">
                  <h3 className="text-sm font-semibold text-primary-700">{CORPORATE_METHOD_LABELS[method]}</h3>
                  {r ? (
                    <>
                      {differs && current.best === method && <span className="stamp stamp-flat">Có lợi hơn</span>}
                      <Row label="Tính trên" value={dong(r.taxBase)} />
                      <Row label="Thuế suất" value={percent(r.rate)} />
                      <Row label="Trước giảm" value={dong(r.taxBeforeReduction)} />
                      <Row label="Giảm 30%" value={dong(r.reduction)} />
                      <Row label="Phải nộp" value={dong(r.tax)} strong />
                    </>
                  ) : (
                    <p className="text-sm text-primary-500">
                      {method === 'income' ? 'Không áp dụng vì không xác định được chi phí.' : current.income.percentageNote}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        </>
      }
    >
      <h3 className="font-semibold text-primary-700">So sánh ba kỳ (đồng)</h3>
      <CompareTable
        caption="Thuế thu nhập doanh nghiệp các kỳ 2026, 2027, 2028"
        corner="Khoản"
        columns={YEARS.map((y) => `Kỳ ${y}`)}
        rows={[
          { label: 'Phương pháp tốt nhất', cells: results.map((r) => SHORT_METHOD[r.best]) },
          { label: 'Thuế trước giảm', cells: bests.map((r) => formatNumber(r.taxBeforeReduction)) },
          { label: 'Giảm 30%', cells: bests.map((r) => formatNumber(r.reduction)) },
          { label: 'Phải nộp', cells: bests.map((r) => formatNumber(r.tax)), strong: true },
        ]}
      />
      <p className="text-xs text-primary-400">
        Kỳ {year} dùng doanh thu kỳ trước đã nhập; hai kỳ còn lại giả định doanh thu, chi phí mọi năm như nhau.
        {sme && ' Miễn 3 năm tính từ ngày cấp đăng ký lần đầu, kỳ nào đã hết hạn thì bỏ chọn ô này để xem.'} Mức tỷ lệ % từ 2027 tạm theo Nghị định 320/2025/NĐ-CP, chờ nghị định
        sửa đổi.
      </p>
      <p className="text-xs text-primary-400">
        Từ 01/01/2027, thu nhập từ cung cấp suất ăn cho cơ sở giáo dục, khám chữa bệnh được miễn thuế TNDN (Luật
        33/2026/QH16). Nếu có, hãy nhập doanh thu, chi phí của phần còn lại.
      </p>
    </TaxCard>
  );
}
