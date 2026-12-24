'use client';

import { useState } from 'react';
import {
  IMPORT_CHANNEL_LABELS,
  calculateImportTax,
  type ImportChannel,
} from '@/lib/importTaxCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CheckField, CompareTable, Headline, MoneyField, NumberField, Row, SelectField, TaxCard, dong, milestones, options, percent } from './fields';

export function ImportTax() {
  const [today] = useState(() => new Date());
  const [customsValue, setCustomsValue] = useState(1_500_000);
  const [dutyPercent, setDutyPercent] = useState(5);
  const [excisePercent, setExcisePercent] = useState(0);
  const [environmentTax, setEnvironmentTax] = useState(0);
  const [vatReduced, setVatReduced] = useState(true);
  const [channel, setChannel] = useState<ImportChannel>('ecommerce');
  const [exempted, setExempted] = useState(0);

  const input = {
    customsValue,
    dutyRate: dutyPercent / 100,
    exciseRate: excisePercent / 100,
    environmentTax,
    vatReduced,
    channel,
    exemptedThisYear: exempted,
  };
  const now = calculateImportTax({ ...input, date: today });
  const columns = milestones(today, [new Date(2027, 0, 1), new Date(2027, 2, 1)]);
  const results = columns.map((c) => calculateImportTax({ ...input, date: c.date }));
  const row = (label: string, pick: (r: typeof now) => number, strong?: boolean) => ({
    label,
    cells: results.map((r) => formatNumber(pick(r))),
    strong,
  });

  return (
    <TaxCard
      title="Thuế nhập khẩu"
      intro="Thuế phải nộp cho hàng mua từ nước ngoài: nhập khẩu, giá trị gia tăng và các thuế đi kèm."
      sources={[
        'Luật Thuế xuất khẩu, thuế nhập khẩu 107/2016/QH13; Nghị định 134/2016/NĐ-CP.',
        'Hàng mua qua sàn từ 01/3/2027: Nghị định 417/2026/NĐ-CP, Điều 12.',
        'Bỏ miễn GTGT hàng giá trị nhỏ: Quyết định 01/2025/QĐ-TTg.',
      ]}
      form={
        <>
          <SelectField label="Kênh nhập hàng" value={channel} onChange={(v) => setChannel(v as ImportChannel)}>
            {options(IMPORT_CHANNEL_LABELS)}
          </SelectField>
          <MoneyField label="Trị giá hải quan (đ)" value={customsValue} onChange={setCustomsValue} />
          <NumberField
            label="Thuế suất nhập khẩu (%)"
            value={dutyPercent}
            onChange={setDutyPercent}
            hint="Tra theo mã hàng trong biểu thuế nhập khẩu."
          />
          {channel === 'ecommerce' && (
            <MoneyField
              label="Trị giá đã được miễn trong năm (đ)"
              value={exempted}
              onChange={setExempted}
              hint="Chỉ tính cho hàng nhận từ 01/3/2027: mỗi năm được miễn tối đa 48 triệu đồng."
            />
          )}
          <CheckField label="Hàng thuộc nhóm được giảm GTGT" checked={vatReduced} onChange={setVatReduced} />
          <details className="border-t border-line">
            <summary className="cursor-pointer py-3 text-sm font-medium text-primary-600">
              Thuế khác: tiêu thụ đặc biệt, bảo vệ môi trường
            </summary>
            <div className="space-y-4">
              <NumberField label="Thuế suất tiêu thụ đặc biệt (%)" value={excisePercent} onChange={setExcisePercent} />
              <MoneyField label="Tiền thuế bảo vệ môi trường (đ)" value={environmentTax} onChange={setEnvironmentTax} />
            </div>
          </details>
        </>
      }
      result={
        <>
          <Headline
            label="Tổng thuế phải nộp hôm nay"
            value={now.totalTax}
            note={now.exemptReason ? `Miễn thuế nhập khẩu. ${now.exemptReason}` : undefined}
          />
          <div className="space-y-2">
            <Row label="Thuế nhập khẩu" value={dong(now.duty)} />
            {now.excise > 0 && <Row label="Thuế tiêu thụ đặc biệt" value={dong(now.excise)} />}
            {now.environmentTax > 0 && <Row label="Thuế bảo vệ môi trường" value={dong(now.environmentTax)} />}
            <Row label={`Thuế GTGT ${percent(now.vatRate)}`} value={dong(now.vat)} />
            <Row label="Giá hàng sau thuế" value={dong(now.landedCost)} strong />
          </div>
        </>
      }
    >
      {columns.length > 1 && (
        <>
          <h3 className="font-semibold text-primary-700">Theo từng mốc (đồng)</h3>
          <CompareTable
            caption="Thuế hàng nhập khẩu theo từng mốc"
            corner="Khoản"
            columns={columns.map((c) => c.label)}
            rows={[
              row('Thuế nhập khẩu', (r) => r.duty),
              ...(now.excise > 0 ? [row('Thuế TTĐB', (r) => r.excise)] : []),
              ...(now.environmentTax > 0 ? [row('Thuế BVMT', (r) => r.environmentTax)] : []),
              row('Thuế GTGT', (r) => r.vat),
              row('Tổng thuế', (r) => r.totalTax, true),
              row('Giá sau thuế', (r) => r.landedCost),
            ]}
          />
        </>
      )}
      <p className="text-xs text-primary-400">
        <span className="stamp stamp-flat mr-2">Dự thảo</span>
        Đề xuất hạ ngưỡng miễn thuế nhập khẩu xuống 100.000 đ mỗi lần, chưa đưa vào phép tính.
      </p>
    </TaxCard>
  );
}
