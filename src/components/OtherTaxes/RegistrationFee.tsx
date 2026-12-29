'use client';

import { useState } from 'react';
import {
  REGISTRATION_ASSET_LABELS,
  calculateRegistrationFee,
  type RegistrationAsset,
} from '@/lib/registrationFeeCalculator';
import { formatNumber } from '@/lib/taxCalculator';
import { CheckField, CompareTable, Headline, MoneyField, Row, SelectField, TaxCard, dong, milestones, options, percent } from './fields';

const CAR_RATES = [10, 11, 12, 13, 14, 15];

export function RegistrationFee() {
  const [today] = useState(() => new Date());
  const [asset, setAsset] = useState<RegistrationAsset>('car-9-seats');
  const [value, setValue] = useState(800_000_000);
  const [firstTime, setFirstTime] = useState(true);
  const [carRate, setCarRate] = useState(10);
  const [family, setFamily] = useState(false);

  const isEv = asset === 'ev-9-seats' || asset === 'ev-other';
  const usesCarRate = firstTime && (asset === 'car-9-seats' || asset === 'pickup-cabin' || asset === 'ev-9-seats');
  const input = {
    value,
    firstTime,
    carRate: carRate / 100,
    familyTransfer: asset === 'house-land' && family,
  };
  const now = calculateRegistrationFee({ ...input, asset, date: today });
  // Xe xăng cùng loại để đối chiếu với xe điện
  const petrolAsset: RegistrationAsset = asset === 'ev-9-seats' ? 'car-9-seats' : 'car-other';
  const columns = milestones(today, [new Date(2027, 0, 1), new Date(2031, 0, 1)]);
  const results = columns.map((c) => calculateRegistrationFee({ ...input, asset, date: c.date }));

  return (
    <TaxCard
      title="Lệ phí trước bạ"
      intro="Số tiền phải nộp khi đăng ký quyền sở hữu nhà đất, ô tô, xe máy và tài sản khác."
      sources={[
        'Nghị định 10/2022/NĐ-CP, sửa đổi bởi Nghị định 175/2025/NĐ-CP.',
        'Ô tô điện: Nghị định 51/2025/NĐ-CP (đến 28/02/2027), Nghị định 202/2026/NĐ-CP (01/3/2027 – hết 31/12/2030).',
        'Giảm cho người có định danh điện tử mức 2 đến hết 28/02/2027: Thông tư 117/2026/TT-BTC (chưa trừ vào số trên).',
      ]}
      form={
        <>
          <SelectField label="Tài sản đăng ký" value={asset} onChange={(v) => setAsset(v as RegistrationAsset)}>
            {options(REGISTRATION_ASSET_LABELS)}
          </SelectField>
          <MoneyField label="Giá tính lệ phí (đ)" value={value} onChange={setValue} />
          {usesCarRate && (
            <SelectField
              label="Mức thu ô tô của địa phương"
              value={carRate}
              onChange={(v) => setCarRate(Number(v))}
              hint="Hà Nội 12%, phần lớn địa phương 10%; xem quyết định của tỉnh, thành phố."
            >
              {CAR_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}
            </SelectField>
          )}
          <div>
            <CheckField label="Đăng ký lần đầu" checked={firstTime} onChange={setFirstTime} />
            {asset === 'house-land' && (
              <CheckField label="Thừa kế, tặng cho trong gia đình" checked={family} onChange={setFamily} />
            )}
          </div>
        </>
      }
      result={
        <>
          <Headline label="Lệ phí trước bạ hôm nay" value={now.fee} note={now.note || undefined} />
          <div className="space-y-2">
            <Row label="Mức thu" value={percent(now.rate)} />
            {now.capped && (
              <>
                <Row label="Tính theo mức thu" value={dong(now.uncappedFee)} />
                <Row label="Trần một tài sản" value={dong(now.fee)} />
              </>
            )}
            {isEv && (
              <Row
                label="Xe xăng cùng giá phải nộp"
                value={dong(calculateRegistrationFee({ ...input, asset: petrolAsset, date: today }).fee)}
              />
            )}
          </div>
        </>
      }
    >
      <h3 className="font-semibold text-primary-700">Theo từng mốc (đồng)</h3>
      <CompareTable
        caption="Lệ phí trước bạ theo từng mốc"
        corner="Khoản"
        columns={columns.map((c) => c.label)}
        rows={[
          { label: 'Mức thu', cells: results.map((r) => percent(r.rate)) },
          { label: 'Phải nộp', cells: results.map((r) => formatNumber(r.fee)), strong: true },
        ]}
      />
      <p className="text-xs text-primary-400">Giả định giá tính lệ phí và mức thu của địa phương không đổi.</p>
    </TaxCard>
  );
}
