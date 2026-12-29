'use client';

// Bảng so sánh thuế theo năm dùng chung cho hộ kinh doanh, cho thuê, content creator
import { CompareTable, Delta } from '@/components/OtherTaxes/fields';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';
import { formatNumber } from '@/lib/taxCalculator';

export interface YearTax {
  year: number;
  pitBeforeReduction: number;
  pitReduction: number;
  vat: number;
  total: number;
}

export function BusinessYearCompare({ data, note, missingExpenseYears = [] }: {
  data: YearTax[];
  note?: string;
  /** Năm bắt buộc tính theo lợi nhuận mà chưa nhập chi phí */
  missingExpenseYears?: number[];
}) {
  const base = data.find((d) => d.year === 2026)!.total;
  const past = data.find((d) => d.year === 2025);
  const dong = (n: number) => `${formatNumber(n)}\u00a0đ`;
  // First later year whose total differs from 2026
  const changed = data.find((d) => d.year > 2026 && d.total !== base);
  const table = (years: YearTax[]) => {
    const row = (label: string, pick: (d: YearTax) => number, strong?: boolean) => ({
      label,
      strong,
      cells: years.map((d) => formatNumber(pick(d))),
    });
    return (
      <CompareTable
        caption="So sánh thuế theo năm"
        corner="Khoản"
        columns={years.map((d) => String(d.year))}
        rows={[
          row('TNCN trước giảm', (d) => d.pitBeforeReduction),
          row('Giảm 30%', (d) => d.pitReduction),
          row('Thuế GTGT', (d) => d.vat),
          row('Tổng thuế', (d) => d.total, true),
          {
            label: 'So với 2026',
            cells: years.map((d) => (d.year === 2026 ? '–' : <Delta key={d.year} value={d.total - base} />)),
          },
        ]}
      />
    );
  };
  return (
    <div className="card">
      <h3 className="font-semibold text-primary-700 mb-1">So sánh theo năm</h3>
      <p className="text-xs text-primary-400 mb-3">Cùng số liệu đang nhập, đơn vị: đồng.<span className="sm:hidden"> Vuốt ngang bảng nếu chưa thấy đủ các năm.</span></p>
      {missingExpenseYears.length > 0 && (
        <p className="mb-3 p-3 rounded-lg bg-seal/5 border border-seal/20 text-sm text-primary-700">
          Chưa nhập chi phí nên thuế TNCN năm {missingExpenseYears.join(', ')} đang tính trên toàn bộ doanh thu, cao hơn thực tế.
          Nhập chi phí có hóa đơn để so sánh đúng.
        </p>
      )}
      <Verdict>
        {changed
          ? `Năm ${changed.year} nộp ${dong(changed.total)}, ${changed.total > base ? 'nhiều' : 'ít'} hơn năm 2026 ${dong(Math.abs(changed.total - base))}.`
          : past && past.total !== base
            ? `Từ năm 2026, thuế như nhau qua các năm: ${dong(base)}.`
            : base === 0
              ? 'Với số đang nhập, không năm nào phải nộp thuế.'
              : `Thuế như nhau qua các năm: ${dong(base)}.`}
      </Verdict>
      {/* Equal totals would draw equal bars (or none at all): the verdict already says it */}
      {data.some((d) => d.total !== base) && <div className="mt-4">
        <CompareBars
          caption="Tổng thuế từng năm, chia thành thuế TNCN sau giảm và thuế GTGT"
          better="lower"
          legend={[
            { key: 'pit', label: 'TNCN sau giảm' },
            { key: 'vat', label: 'GTGT' },
          ]}
          rows={data.map((d) => ({
            label: String(d.year),
            segments: [
              { key: 'pit', value: d.pitBeforeReduction - d.pitReduction },
              { key: 'vat', value: d.vat },
            ],
            value: d.total,
            delta: d.year === 2026 ? undefined : d.total - base,
            emphasis: d.year === (changed?.year ?? 2026),
          }))}
        />
      </div>}
      <div className="h-4" />
      {past ? (
        <>
          {/* Phones fit three columns: keep 2026 onwards, print 2025 as a line of text */}
          <div className="sm:hidden">
            {table(data.filter((d) => d !== past))}
            <p className="mt-2 text-xs text-primary-400">Năm 2025: tổng thuế {formatNumber(past.total)}.</p>
          </div>
          <div className="max-sm:hidden">{table(data)}</div>
        </>
      ) : (
        table(data)
      )}
      {note && <p className="mt-2 text-xs text-primary-400">{note}</p>}
    </div>
  );
}
