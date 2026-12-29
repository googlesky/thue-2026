'use client';

import { useState } from 'react';
import Link from 'next/link';
import { benefitByCapYear, unemploymentBenefit } from '@/lib/unemploymentBenefit';
import { formatNumber, type RegionType } from '@/lib/taxCalculator';
import { toolPath } from '@/lib/toolPages';
import { CompareBars } from './ui/CompareBars';
import { CompareTable, Headline, MoneyField, NumberField, Row, SelectField, TaxCard, dong } from './OtherTaxes/fields';

const REGIONS = [[1, 'I'], [2, 'II'], [3, 'III'], [4, 'IV']] as const;
const monthLabel = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

/** Twelve boxes, one per possible month of benefit */
function MonthStrip({ months }: { months: number }) {
  return (
    <div>
      <p className="eyebrow mb-1.5">{`Số tháng hưởng: ${months}/12`}</p>
      <div className="grid grid-cols-12 gap-1" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={i}
            className={`font-data flex h-8 items-center justify-center rounded-sm border text-[11px] ${
              i < months ? 'border-primary-600 bg-primary-600 font-semibold text-white' : 'border-dashed border-line text-primary-300'
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

export function UnemploymentBenefit() {
  const [today] = useState(() => new Date());
  const [averageSalary, setAverageSalary] = useState(30_000_000);
  const [paidMonths, setPaidMonths] = useState(36);
  const [region, setRegion] = useState<RegionType>(1);
  // Months relative to the month of `today`
  const [offset, setOffset] = useState(0);

  const monthAt = (n: number) => new Date(today.getFullYear(), today.getMonth() + n, 15);
  const lastMonth = monthAt(offset);
  const r = unemploymentBenefit({ averageSalary, paidMonths, region, lastMonth });
  const { in2026, from2027 } = benefitByCapYear({ averageSalary, paidMonths, region });
  const regionName = REGIONS[region - 1][1];
  const gain = from2027.total - in2026.total;

  return (
    <TaxCard
      title="Trợ cấp thất nghiệp"
      intro="Mỗi tháng bao nhiêu, mấy tháng, tổng cộng bao nhiêu."
      sources={[
        'Luật Việc làm số 74/2025/QH15: Điều 38 (điều kiện), Điều 39 (mức hưởng, thời gian, thời điểm hưởng).',
        'Lương tối thiểu vùng: NĐ 293/2025/NĐ-CP (năm 2026), NĐ 399/2026/NĐ-CP (từ 01/01/2027).',
        'Không chịu thuế TNCN: điểm c khoản 2 Điều 3 Luật Thuế TNCN 109/2025/QH15; điểm h khoản 3 Điều 8 NĐ 253/2026/NĐ-CP.',
      ]}
      form={
        <>
          <MoneyField
            label="Lương đóng bảo hiểm thất nghiệp bình quân 6 tháng cuối"
            value={averageSalary}
            onChange={setAverageSalary}
            max={1e12}
            hint="Là mức lương ghi trong quá trình đóng bảo hiểm (xem trên VssID), không phải lương thực nhận."
          />
          <NumberField
            label="Số tháng đã đóng, chưa hưởng trợ cấp"
            value={paidMonths}
            onChange={(v) => setPaidMonths(Math.min(600, Math.floor(v)))}
            hint="Cộng dồn các lần đóng chưa hưởng."
          />
          <SelectField label="Vùng lương tối thiểu" value={region} onChange={(v) => setRegion(Number(v) as RegionType)}>
            {REGIONS.map(([id, name]) => <option key={id} value={id}>{`Vùng ${name}`}</option>)}
          </SelectField>
          <SelectField label="Tháng cuối cùng đóng bảo hiểm thất nghiệp" value={offset} onChange={(v) => setOffset(Number(v))}>
            {Array.from({ length: 10 }, (_, i) => i - 3).map((n) => <option key={n} value={n}>{monthLabel(monthAt(n))}</option>)}
          </SelectField>
        </>
      }
      result={
        <>
          <Headline
            label="Tổng trợ cấp dự kiến"
            value={r.total}
            note={
              r.months === 0
                ? 'Chưa đóng đủ 12 tháng nên chưa đủ điều kiện hưởng (Điều 38 khoản 1 điểm b).'
                : r.monthly === 0
                  ? 'Nhập lương đóng bảo hiểm bình quân để xem số tiền.'
                  : `${dong(r.monthly)} mỗi tháng × ${r.months} tháng`
            }
          />
          {r.months > 0 && <MonthStrip months={r.months} />}
          {r.total > 0 && (
            <>
              <div className="space-y-2">
                <Row label="60% lương" value={dong(r.uncapped)} />
                <Row label={`Trần vùng ${regionName}, ${monthLabel(lastMonth)}`} value={dong(r.cap)} />
                <Row label="Mỗi tháng nhận" value={dong(r.monthly)} strong />
              </div>
              <p className="text-sm text-primary-500">
                {r.capped
                  ? <>Chạm mức trần: phần vượt, <span className="font-data font-semibold text-seal">{dong(r.uncapped - r.cap)}</span> mỗi tháng, không được chi.</>
                  : 'Chưa chạm mức trần.'}
              </p>
              <div className="border-t border-line pt-4">
                <p className="eyebrow mb-2">Mỗi tháng: đóng cuối 2026 hay 2027</p>
                {gain === 0 ? (
                  <p className="text-sm text-primary-600">
                    Với mức lương này, đóng tháng cuối trong năm 2026 hay từ 01/2027 đều nhận như nhau.
                  </p>
                ) : (
                  <>
                    <p className="mb-3 text-sm text-primary-600">
                      Đóng tháng cuối từ 01/2027 thay vì trong năm 2026, tổng trợ cấp thêm{' '}
                      <span className="font-data font-semibold text-rise">{dong(gain)}</span>.
                    </p>
                    <CompareBars
                      caption="Trợ cấp mỗi tháng theo tháng cuối cùng đóng bảo hiểm thất nghiệp"
                      better="higher"
                      rows={[
                        { label: 'Trong năm 2026', year: in2026, emphasis: lastMonth.getFullYear() < 2027 },
                        { label: 'Từ 01/2027', year: from2027, emphasis: lastMonth.getFullYear() >= 2027 },
                      ].map(({ label, year, emphasis }) => ({
                        label,
                        emphasis,
                        note: <>Tổng <span className="font-data">{dong(year.total)}</span></>,
                        segments: [{ key: 'monthly', value: year.monthly }],
                        delta: year === from2027 ? from2027.monthly - in2026.monthly : undefined,
                      }))}
                    />
                  </>
                )}
              </div>
            </>
          )}
        </>
      }
    >
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-semibold text-primary-700">Mức trợ cấp tối đa mỗi tháng theo tháng cuối cùng đóng</p>
        <CompareTable
          caption="Mức trợ cấp tối đa mỗi tháng theo tháng cuối cùng đóng"
          corner="Vùng"
          columns={['Trong năm 2026', 'Từ 01/2027']}
          rows={REGIONS.map(([id, name]) => {
            const caps = benefitByCapYear({ averageSalary: 0, paidMonths: 0, region: id });
            return { label: name, cells: [formatNumber(caps.in2026.cap), formatNumber(caps.from2027.cap)], strong: id === region };
          })}
        />
        <p className="text-sm text-primary-500 max-w-prose">
          Mức trần bằng 5 lần lương tối thiểu vùng, chốt theo tháng cuối cùng bạn đóng. Tháng cuối cùng đóng nằm trong năm 2026 thì theo mức 2026, kể cả khi nhận
          trợ cấp trong năm 2027.
        </p>
        <p className="text-sm text-primary-500 max-w-prose">
          Nếu tháng đóng cuối là 12/2026 mà hợp đồng chấm dứt trong tháng 01/2027 thì hai văn bản viết khác nhau: Luật Việc làm tính theo tháng cuối cùng đóng,
          Nghị định 374/2025/NĐ-CP tính theo lúc chấm dứt hợp đồng. Hãy hỏi trung tâm dịch vụ việc làm nơi nộp hồ sơ.
        </p>
      </div>
      <div className="max-w-prose space-y-2 text-sm text-primary-600">
        <h3 className="pt-2 font-semibold text-primary-700">Điều kiện hưởng</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Chấm dứt hợp đồng lao động hoặc hợp đồng làm việc đúng luật. Đơn phương nghỉ việc trái luật, hoặc nghỉ khi đã đủ điều kiện hưởng lương hưu, thì không được hưởng.</li>
          <li>Đã đóng từ đủ 12 tháng trở lên trong 24 tháng trước khi nghỉ. Với hợp đồng có thời hạn từ đủ 1 tháng đến dưới 12 tháng: đủ 12 tháng trong 36 tháng trước khi nghỉ.</li>
          <li>Nộp đủ hồ sơ trong 3 tháng kể từ ngày chấm dứt hợp đồng.</li>
          <li>Trong 10 ngày làm việc kể từ ngày nộp đủ hồ sơ vẫn chưa có việc làm thuộc diện đóng bảo hiểm xã hội bắt buộc, và không thuộc các trường hợp như đi nghĩa vụ quân sự, đi học trên 12 tháng, ra nước ngoài định cư.</li>
        </ul>
        <p>Trợ cấp tính từ ngày làm việc thứ 11 kể từ ngày nộp đủ hồ sơ.</p>
        <p>Trong thời gian hưởng, quỹ bảo hiểm thất nghiệp đóng bảo hiểm y tế cho bạn.</p>
        <p>Trợ cấp thất nghiệp không tính vào thu nhập chịu thuế TNCN.</p>
        <Link href={toolPath('severance')} className="inline-flex min-h-[44px] items-center font-medium underline underline-offset-4">
          Trợ cấp thôi việc, BHXH một lần
        </Link>
      </div>
    </TaxCard>
  );
}
