'use client';

import { useState } from 'react';
import {
  CAR_POWERTRAIN_LABELS,
  EXCISE_GROUP_LABELS,
  EXCISE_ITEMS,
  basePriceFromRetail,
  calculateExcise,
  projectExcise,
  type CarPowertrain,
  type ExciseGroup,
  type ExciseItem,
} from '@/lib/exciseTaxCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CompareTable, Headline, MoneyField, NumberField, Row, SelectField, TaxCard, dong, options, percent } from './fields';

const GROUP_PRICES: Record<ExciseGroup, number> = {
  tobacco: 25_000,
  alcohol: 300_000,
  drink: 10_000,
  car: 700_000_000,
  vehicle: 60_000_000,
  fuel: 20_000,
  other: 100_000,
  service: 500_000,
};

const ITEM_PRICES: Record<string, number> = {
  beer: 15_000,
  cigar: 150_000,
  'pipe-tobacco': 150_000,
  aircraft: 100_000_000_000,
  yacht: 5_000_000_000,
  'air-conditioner': 30_000_000,
};

const defaultPrice = (item: ExciseItem) => ITEM_PRICES[item.id] ?? GROUP_PRICES[item.group];

export function ExciseTax() {
  const [today] = useState(() => new Date());
  const [itemId, setItemId] = useState('beer');
  const [powertrain, setPowertrain] = useState<CarPowertrain>('petrol');
  const [price, setPrice] = useState(15_000);
  const [quantity, setQuantity] = useState(1);

  const item = EXCISE_ITEMS.find((i) => i.id === itemId)!;
  const isCar = item.group === 'car' && !item.electric;
  const fuel = item.group === 'fuel';
  const unitPrice = basePriceFromRetail({ itemId, retailPrice: price, date: today, powertrain });
  const now = calculateExcise({ itemId, unitPrice, quantity, date: today, powertrain });
  const rows = projectExcise({
    itemId,
    retailPrice: price,
    quantity: 1,
    fromDate: today,
    years: Math.max(1, 2032 - today.getFullYear()),
    powertrain,
  });
  const hasAbsolute = rows.some((r) => r.absolute > 0);
  const change = (retail: number) => {
    const diff = price > 0 ? retail / price - 1 : 0;
    if (Math.abs(diff) < 0.0005) return <span className="text-primary-400">0%</span>;
    return (
      <span className={`whitespace-nowrap ${diff > 0 ? 'text-seal' : 'text-rise'}`}>
        {diff > 0 ? '+' : '−'}{(Math.abs(diff) * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
      </span>
    );
  };

  return (
    <TaxCard
      title="Thuế tiêu thụ đặc biệt"
      intro="Trong giá bạn trả hôm nay có bao nhiêu thuế, và giá sẽ ra sao theo lộ trình đến 2031."
      sources={[
        'Luật Thuế tiêu thụ đặc biệt 66/2025/QH15, sửa đổi bởi Luật 09/2026/QH16.',
        'Xăng 0% từ 01/11/2026 đến hết 31/3/2027: Nghị quyết 45/2026/NQ-CP (nguồn báo chí).',
      ]}
      form={
        <>
          <SelectField
            label="Mặt hàng, dịch vụ"
            value={itemId}
            onChange={(id) => {
              setItemId(id);
              setPrice(defaultPrice(EXCISE_ITEMS.find((i) => i.id === id)!));
            }}
          >
            {Object.entries(EXCISE_GROUP_LABELS).map(([group, label]) => (
              <optgroup key={group} label={label}>
                {EXCISE_ITEMS.filter((i) => i.group === group).map((i) => (
                  <option key={i.id} value={i.id}>{i.label}</option>
                ))}
              </optgroup>
            ))}
          </SelectField>
          {isCar && (
            <SelectField label="Loại động cơ" value={powertrain} onChange={(v) => setPowertrain(v as CarPowertrain)}>
              {options(CAR_POWERTRAIN_LABELS)}
            </SelectField>
          )}
          <MoneyField label={`Giá bán lẻ hiện nay, mỗi ${item.unit} (đ)`} value={price} onChange={setPrice} />
          <NumberField label={`Số lượng (${item.unit})`} value={quantity} onChange={setQuantity} />
        </>
      }
      result={
        <>
          <Headline
            label="Thuế tiêu thụ đặc biệt hôm nay"
            value={now.excise}
            note={fuel && now.rate === 0 ? 'Xăng đang áp dụng thuế suất 0% đến hết 31/3/2027.' : undefined}
          />
          <div className="space-y-2">
            <Row label="Giá chưa thuế" value={dong(now.base)} />
            <Row label={`Thuế theo tỷ lệ ${percent(now.rate)}`} value={dong(now.adValorem)} />
            {now.absolute > 0 && (
              <Row label={`Thuế tuyệt đối ${formatNumber(now.absolute)} ${item.absoluteUnit}`} value={dong(now.absoluteTax)} />
            )}
            {now.environment > 0 && <Row label="Thuế bảo vệ môi trường" value={dong(now.environment)} />}
            <Row label={`Thuế GTGT ${percent(now.vatRate)}`} value={dong(now.vat)} />
            <Row label="Giá bán lẻ" value={dong(now.total)} strong />
          </div>
          {fuel && (
            <p className="text-xs text-primary-400">
              Từ 01/01/2027 giá xăng cộng thêm GTGT 10% và thuế bảo vệ môi trường theo mức luật. Thuế bảo vệ môi trường chỉ đúng khi không có nghị quyết kéo dài mức 0 đồng.
            </p>
          )}
        </>
      }
    >
      <h3 className="font-semibold text-primary-700">Lộ trình theo năm, tính mỗi {item.unit} (đồng)</h3>
      <CompareTable
        caption={`Thuế tiêu thụ đặc biệt và giá bán lẻ dự kiến của ${item.label} theo năm`}
        corner="Năm"
        columns={['Thuế suất', ...(hasAbsolute ? ['Tuyệt đối'] : []), 'Thuế TTĐB', 'Giá bán lẻ', 'So với nay']}
        rows={rows.map((r) => ({
          label: String(r.year),
          cells: [
            percent(r.rate),
            ...(hasAbsolute ? [formatNumber(r.absolute)] : []),
            formatNumber(r.excise),
            formatNumber(r.retailPrice),
            change(r.retailPrice),
          ],
        }))}
      />
      <p className="text-xs text-primary-400">
        Giả định giá chưa thuế giữ nguyên và người bán chuyển hết thuế vào giá. Mỗi năm tính tại ngày 01/7; riêng năm nay
        tính tại hôm nay nếu đã qua ngày đó.
      </p>
    </TaxCard>
  );
}
