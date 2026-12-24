'use client';

// Bảng so sánh thuế theo năm dùng chung cho hộ kinh doanh, cho thuê, content creator
import { CompareTable, Delta } from '@/components/OtherTaxes/fields';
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
      <h3 className="font-semibold text-gray-900 mb-1">So sánh theo năm</h3>
      <p className="text-xs text-gray-500 mb-3">Cùng số liệu đang nhập, đơn vị: đồng.<span className="sm:hidden"> Vuốt ngang bảng nếu chưa thấy đủ các năm.</span></p>
      {missingExpenseYears.length > 0 && (
        <p className="mb-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Chưa nhập chi phí nên thuế TNCN năm {missingExpenseYears.join(', ')} đang tính trên toàn bộ doanh thu, cao hơn thực tế.
          Nhập chi phí có hóa đơn để so sánh đúng.
        </p>
      )}
      {past ? (
        <>
          {/* Điện thoại chỉ đủ chỗ ba cột: ưu tiên nay và sắp tới, năm 2025 ghi thành dòng chữ */}
          <div className="sm:hidden">
            {table(data.filter((d) => d !== past))}
            <p className="mt-2 text-xs text-gray-500">Năm 2025: tổng thuế {formatNumber(past.total)}.</p>
          </div>
          <div className="max-sm:hidden">{table(data)}</div>
        </>
      ) : (
        table(data)
      )}
      {note && <p className="mt-2 text-xs text-gray-500">{note}</p>}
    </div>
  );
}
