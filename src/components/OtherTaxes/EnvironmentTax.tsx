'use client';

import { useState } from 'react';
import {
  ENVIRONMENT_ITEMS,
  ENVIRONMENT_TAX_DRAFT_NOTE,
  ENVIRONMENT_TAX_DRAFT_UNTIL,
  calculateEnvironmentTax,
  getEnvironmentTaxRate,
} from '@/lib/environmentTaxCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CompareTable, Delta, Headline, NumberField, Row, SelectField, TaxCard, dong, milestones, percent } from './fields';

export function EnvironmentTax() {
  const [today] = useState(() => new Date());
  const [itemId, setItemId] = useState('e10');
  const [quantity, setQuantity] = useState(40);

  const item = ENVIRONMENT_ITEMS.find((i) => i.id === itemId)!;
  const draftOpen = today < new Date(ENVIRONMENT_TAX_DRAFT_UNTIL.getTime() + 86_400_000);
  // Fuels covered by the draft: those at 0 in 2026 and above 0 by law from 2027
  const awaitingResolution = draftOpen && today >= new Date(2027, 0, 1) && item.rate2026 === 0;
  const columns = milestones(today, [new Date(2027, 0, 1)]);
  const amounts = columns.map((c) => calculateEnvironmentTax({ itemId, quantity, date: c.date }));

  return (
    <TaxCard
      title="Thuế bảo vệ môi trường"
      intro="Thuế tính theo số lượng xăng dầu, than, túi ni lông và một số hóa chất."
      sources={[
        'Nghị quyết 579/2018/UBTVQH14 (biểu thuế, áp dụng lại từ 01/01/2027).',
        'Mức giảm đến hết 31/12/2026: Nghị quyết 109/2025/UBTVQH15, Nghị quyết 19/2026/QH16, Nghị quyết 43/2026/NQ-CP.',
      ]}
      form={
        <>
          <SelectField label="Mặt hàng" value={itemId} onChange={setItemId}>
            {ENVIRONMENT_ITEMS.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </SelectField>
          <NumberField
            label={`Số lượng (${item.unit})`}
            value={quantity}
            onChange={setQuantity}
            hint={item.fossilShare ? `Chỉ tính thuế trên ${percent(item.fossilShare)} xăng gốc hóa thạch.` : undefined}
          />
        </>
      }
      result={
        <>
          <Headline
            label="Thuế bảo vệ môi trường hôm nay"
            value={amounts[0]}
            note={awaitingResolution ? 'Mức theo luật khi không có nghị quyết kéo dài mức 0 đồng; xem ghi chú dự thảo bên dưới.' : undefined}
          />
          <Row label={`Mức thu mỗi ${item.unit}`} value={dong(getEnvironmentTaxRate(itemId, today))} />
          {columns.length > 1 && (
            <CompareTable
              caption="Thuế bảo vệ môi trường hôm nay và từ 01/01/2027"
              corner="Đồng"
              columns={columns.map((c) => c.label)}
              rows={[
                { label: 'Phải nộp', cells: amounts.map(formatNumber), strong: true },
                { label: 'Chênh lệch', cells: ['', <Delta key="d" value={amounts[1] - amounts[0]} />] },
              ]}
            />
          )}
        </>
      }
    >
      <h3 className="font-semibold text-primary-700">Toàn bộ mức thuế (đồng)</h3>
      <CompareTable
        caption="Mức thuế bảo vệ môi trường năm 2026 và 2027"
        corner="Mặt hàng"
        columns={['2026', '2027']}
        rows={ENVIRONMENT_ITEMS.map((i) => ({
          label: `${i.label} (${i.unit})`,
          cells: [new Date(2026, 11, 31), new Date(2027, 0, 1)].map((d) => formatNumber(getEnvironmentTaxRate(i.id, d))),
        }))}
      />
      {draftOpen && (
        <p className="text-xs text-primary-500">
          <span className="stamp stamp-flat mr-2">Dự thảo</span>
          {ENVIRONMENT_TAX_DRAFT_NOTE}
        </p>
      )}
    </TaxCard>
  );
}
