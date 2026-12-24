'use client';

import { useState } from 'react';
import {
  LAND_KIND_LABELS,
  LAND_RELIEF_LABELS,
  calculateLandTax,
  compareLandPrices,
  type LandKind,
  type LandRelief,
} from '@/lib/landTaxCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CheckField, CompareTable, Delta, Headline, MoneyField, NumberField, Row, SelectField, TaxCard, dong, options, percent } from './fields';

const area = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

export function LandTax() {
  const [today] = useState(() => new Date());
  const [kind, setKind] = useState<LandKind>('residential');
  const [landArea, setLandArea] = useState(200);
  const [flatArea, setFlatArea] = useState(70);
  const [price, setPrice] = useState(30_000_000);
  // null: chưa sửa, lấy bằng giá hiện tại
  const [newPrice, setNewPrice] = useState<number | null>(null);
  const [quota, setQuota] = useState(150);
  const [buildingArea, setBuildingArea] = useState(2000);
  const [floorArea, setFloorArea] = useState(10000);
  const [basementArea, setBasementArea] = useState(2000);
  const [relief, setRelief] = useState<LandRelief>('none');
  const [organization, setOrganization] = useState(false);

  const apartment = kind === 'apartment';
  const year = today.getFullYear();
  const input = {
    kind,
    area: apartment ? flatArea : landArea,
    quota,
    allocation: { landArea: buildingArea, totalFloorArea: floorArea, basementArea },
    relief,
    organization,
  };
  const missing = !input.area
    ? 'Nhập diện tích đất'
    : kind === 'residential' && !quota
      ? 'Nhập hạn mức đất ở của địa phương'
      : apartment && (!buildingArea || !floorArea)
        ? 'Nhập diện tích đất xây dựng và tổng diện tích sàn của tòa nhà'
        : !price
          ? 'Nhập giá đất theo bảng giá'
          : null;
  // Thuế cả năm, lấy mức thuế suất cuối năm
  const now = calculateLandTax({ ...input, pricePerM2: price, date: new Date(year, 11, 31) });
  const next = compareLandPrices({ ...input, currentPrice: price, newPrice: newPrice || price });

  return (
    <TaxCard
      title="Thuế sử dụng đất phi nông nghiệp"
      intro="Thuế đất ở, chung cư và đất kinh doanh mỗi năm, kể cả khi áp dụng bảng giá đất mới."
      sources={[
        'Luật Thuế sử dụng đất phi nông nghiệp (văn bản hợp nhất 190/VBHN-VPQH ngày 21/12/2026).',
        'Hạn nộp: 31/10 hằng năm.',
      ]}
      form={
        <>
          <SelectField label="Loại đất" value={kind} onChange={(v) => setKind(v as LandKind)}>
            {options(LAND_KIND_LABELS)}
          </SelectField>
          {apartment ? (
            <NumberField key="flat" label="Diện tích căn hộ (m²)" value={flatArea} onChange={setFlatArea} />
          ) : (
            <NumberField key="land" label="Diện tích đất (m²)" value={landArea} onChange={setLandArea} />
          )}
          <MoneyField label="Giá đất theo bảng giá (đ/m²)" value={price} onChange={setPrice} />
          {kind === 'residential' && (
            <NumberField
              label="Hạn mức đất ở (m²)"
              value={quota}
              onChange={setQuota}
              hint="Mỗi tỉnh, thành phố quy định một mức riêng."
            />
          )}
          {apartment && (
            <>
              <NumberField label="Diện tích đất xây dựng tòa nhà (m²)" value={buildingArea} onChange={setBuildingArea} />
              <NumberField label="Tổng diện tích sàn các căn hộ (m²)" value={floorArea} onChange={setFloorArea} />
              <NumberField label="Diện tích tầng hầm (m²)" value={basementArea} onChange={setBasementArea} hint="Không có hầm thì để trống." />
            </>
          )}
          <SelectField label="Miễn, giảm" value={relief} onChange={(v) => setRelief(v as LandRelief)}>
            {options(LAND_RELIEF_LABELS)}
          </SelectField>
          <CheckField label="Chủ đất là tổ chức, doanh nghiệp" checked={organization} onChange={setOrganization} />
          {year < 2028 && (
            <MoneyField
              label="Giá đất theo bảng giá mới, từ 2028 (đ/m²)"
              value={newPrice ?? price}
              onChange={setNewPrice}
              hint="Để trống thì lấy bằng giá hiện tại."
              placeholder={formatNumber(price)}
            />
          )}
        </>
      }
      result={
        missing ? (
          <p className="text-sm font-medium text-seal">{missing}</p>
        ) : (
          <>
            <Headline
              label={`Thuế đất năm ${year}`}
              value={now.tax}
              note={
                now.belowMinimum
                  ? now.relief === now.taxBeforeRelief
                    ? 'Thuộc diện được miễn thuế.'
                    : 'Hộ gia đình, cá nhân được miễn: tổng thuế cả năm không quá 50.000 đ.'
                  : undefined
              }
            />
            <div className="space-y-2">
              {apartment && <Row label="Diện tích đất được phân bổ" value={`${area(now.taxableArea)} m²`} />}
              {now.tiers.filter((t) => t.area > 0).map((t) => (
                <Row key={t.rate} label={`${area(t.area)} m² × ${percent(t.rate)}`} value={dong(t.tax)} />
              ))}
              {now.relief > 0 && <Row label="Được miễn, giảm" value={`−${dong(now.relief)}`} />}
              <Row label="Phải nộp" value={dong(now.tax)} strong />
            </div>
            {kind === 'abandoned' && (
              <p className="text-xs text-primary-400">Đất bỏ hoang: từ 01/7/2027 thuế suất là 0,2%, trước đó 0,15%. Số ở đây tính tròn năm theo mức đang xét; riêng năm 2027 có hai mức nên số thực nộp có thể thấp hơn.</p>
            )}
          </>
        )
      }
    >
      {year < 2028 && !missing && (
        <>
          <h3 className="font-semibold text-primary-700">Khi áp dụng bảng giá đất mới (đồng)</h3>
          <CompareTable
            caption="Thuế đất năm 2027 và 2028"
            corner="Khoản"
            columns={['Năm 2027', 'Năm 2028']}
            rows={[
              { label: 'Giá đất mỗi m²', cells: [formatNumber(price), formatNumber(newPrice || price)] },
              { label: 'Phải nộp', cells: [formatNumber(next.year2027.tax), formatNumber(next.year2028.tax)], strong: true },
              { label: 'Chênh lệch', cells: ['', <Delta key="d" value={next.difference} />] },
            ]}
          />
          <p className="text-xs text-primary-400">
            Năm 2027 vẫn theo giá của chu kỳ hiện tại; từ 01/01/2028 theo bảng giá đất mới.
          </p>
        </>
      )}
    </TaxCard>
  );
}
