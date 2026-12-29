'use client';

import { useMemo, useRef, useState } from 'react';
import { exportToCSV } from '@/lib/exportUtils';
import { MAX_ROWS, SAMPLE, computePayroll, parsePayroll, payrollTable, payrollTsv, type Field, type Mapping } from '@/lib/payrollBatch';
import { formatNumber, type RegionType } from '@/lib/taxCalculator';
import { CheckField, Delta, Row, SelectField, TaxCard, dong } from './OtherTaxes/fields';

const REGIONS = ['I', 'II', 'III', 'IV'];
const FIELDS: [Field, string][] = [['name', 'Cột họ tên'], ['gross', 'Cột lương gộp'], ['dependents', 'Cột số người phụ thuộc'], ['insurance', 'Cột lương đóng bảo hiểm']];
const monthLabel = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
const button = 'min-h-[44px] flex-1 whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-semibold transition-colors';
const th = 'px-2 py-2 text-right align-bottom font-semibold';
const td = 'px-2 py-2 text-right align-top font-data whitespace-nowrap';
// The name column stays in view while the numbers scroll
const nameCell = 'sticky left-0 bg-white px-2 py-2 text-left align-top';

const columnsKey = (columns: { label: string }[]) => columns.map((c) => c.label).join('\t');

export function PayrollBatch() {
  const [today] = useState(() => new Date());
  const [text, setText] = useState(SAMPLE);
  // Columns chosen by hand, kept while the pasted list has the same columns
  const [picked, setPicked] = useState<{ columns: string; mapping: Partial<Mapping> }>({ columns: '', mapping: {} });
  const [offset, setOffset] = useState(0);
  const [region, setRegion] = useState<RegionType>(1);
  const [unionFee, setUnionFee] = useState(true);
  const [copy, setCopy] = useState<'done' | 'failed' | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  // Mid-month, so that rules starting on the 1st apply to the whole month
  const monthAt = (n: number) => new Date(today.getFullYear(), today.getMonth() + n, 15);
  const month = monthAt(offset);
  const previousMonth = monthAt(offset - 1);

  const parsed = useMemo(() => {
    const auto = parsePayroll(text);
    return picked.columns === columnsKey(auto.columns) ? parsePayroll(text, picked.mapping) : auto;
  }, [text, picked]);
  const pick = (field: Field, column: number) => {
    const columns = columnsKey(parsed.columns);
    setPicked({ columns, mapping: { ...(picked.columns === columns ? picked.mapping : {}), [field]: column } });
  };
  const chooseColumns = text !== SAMPLE && parsed.columns.length > 1;
  const noSalaryColumn = chooseColumns && parsed.mapping.gross < 0;
  const current = useMemo(
    () => computePayroll(parsed.rows, { month: new Date(today.getFullYear(), today.getMonth() + offset, 15), region, unionFee }),
    [parsed, today, offset, region, unionFee],
  );
  const previous = useMemo(
    () => computePayroll(parsed.rows, { month: new Date(today.getFullYear(), today.getMonth() + offset - 1, 15), region, unionFee }),
    [parsed, today, offset, region, unionFee],
  );
  const { lines, total, minimumWage } = current;

  const netChange = total.net - previous.total.net;
  const costChange = total.cost - previous.total.cost;
  const below = lines.filter((l) => l.belowMinimum).length;
  const source = useMemo(() => text.split(/\r\n?|\n/), [text]);

  const copyTable = async () => {
    try {
      await navigator.clipboard.writeText(payrollTsv(payrollTable(lines, total)));
      setCopy('done');
    } catch {
      setCopy('failed');
    }
    setTimeout(() => setCopy(null), 2000);
  };

  const downloadCsv = () => {
    const table = payrollTable(lines, total);
    exportToCSV(table.headers, table.rows, `bang-luong-${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}.csv`);
  };

  return (
    <TaxCard
      title="Bảng lương cả danh sách"
      intro="Dán danh sách lương, xem ngay mỗi người về tay bao nhiêu và công ty chi bao nhiêu."
      sources={[
        'Luật Bảo hiểm xã hội 41/2024/QH15, Luật Bảo hiểm y tế, Luật Việc làm 74/2025/QH15: tỷ lệ và mức trần đóng bảo hiểm.',
        'Nghị định 424/2026/NĐ-CP: quỹ tai nạn lao động 0,3% từ 01/02/2027 đến hết 31/12/2027.',
        'Luật Thuế TNCN 109/2025/QH15, Nghị định 253/2026/NĐ-CP: biểu thuế 5 bậc, giảm trừ gia cảnh.',
        'Nghị định 293/2025/NĐ-CP, Nghị định 399/2026/NĐ-CP: lương tối thiểu vùng 2026, 2027.',
        'Kinh phí công đoàn: 2% quỹ tiền lương làm căn cứ đóng BHXH (Luật Công đoàn 2024 Điều 29).',
      ]}
      form={
        <>
          <div>
            <div className="flex items-end justify-between gap-3 mb-1">
              <label htmlFor="payroll-list" className="block text-sm font-medium text-primary-600">Danh sách lương</label>
              <button
                type="button"
                onClick={() => { setText(text ? '' : SAMPLE); input.current?.focus(); }}
                className="min-h-[44px] text-sm font-medium text-primary-600 underline underline-offset-4"
              >
                {text ? 'Xóa để dán' : 'Dùng danh sách mẫu'}
              </button>
            </div>
            <textarea
              id="payroll-list"
              ref={input}
              rows={8}
              wrap="off"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              value={text}
              placeholder="Họ tên; Lương gộp; NPT"
              onChange={(e) => setText(e.target.value)}
              className="input-field font-data text-base !px-2 sm:!px-3 tracking-tighter sm:tracking-normal [tab-size:4]"
            />
            <p className="text-xs text-primary-500 mt-1">
              Mỗi dòng một người: Họ tên; Lương gộp; Số người phụ thuộc; Lương đóng bảo hiểm. Hai cột cuối bỏ trống được.
              Dán từ Excel kèm dòng tiêu đề thì thứ tự cột nào cũng được.
            </p>
            <p className="text-xs text-primary-500 mt-1">
              Danh sách được tính ngay trên máy bạn, không gửi đi đâu và không lưu lại. Đóng hoặc tải lại trang là mất.
            </p>
          </div>
          {chooseColumns && (
            <fieldset className="border-l-2 border-primary-600 pl-3">
              <legend className="sr-only">Các cột đang dùng để tính</legend>
              <p className="text-sm text-primary-600 mb-2">Kiểm tra các cột đang dùng, sai thì chọn lại.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FIELDS.map(([field, label]) => (
                  <SelectField key={field} label={label} value={parsed.mapping[field]} onChange={(v) => pick(field, Number(v))}>
                    <option value={-1}>{field === 'gross' ? 'Hãy chọn cột' : 'Không có'}</option>
                    {parsed.columns.map((c, i) => (
                      <option key={i} value={i}>{c.label || `Cột ${i + 1}`}{c.sample && ` (${c.sample.slice(0, 24)})`}</option>
                    ))}
                  </SelectField>
                ))}
              </div>
              {parsed.otherPay !== undefined && (
                <p className="text-sm font-semibold text-seal mt-2 break-words">
                  Cột “{parsed.columns[parsed.otherPay].label}” có số khác với cột lương đang dùng. Nếu đó mới là tổng thu nhập trước bảo hiểm và
                  thuế thì hãy chọn cột đó.
                </p>
              )}
            </fieldset>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField label="Tháng tính lương" value={offset} onChange={(v) => setOffset(Number(v))}>
              {[-1, 0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{monthLabel(monthAt(n))}</option>)}
            </SelectField>
            <SelectField label="Vùng lương tối thiểu" value={region} onChange={(v) => setRegion(Number(v) as RegionType)}>
              {REGIONS.map((r, i) => <option key={r} value={i + 1}>Vùng {r}</option>)}
            </SelectField>
          </div>
          <CheckField label="Tính cả kinh phí công đoàn 2%" checked={unionFee} onChange={setUnionFee} />
        </>
      }
      result={
        lines.length === 0 ? (
          <p className={`text-sm ${noSalaryColumn ? 'font-semibold text-seal' : 'text-primary-500'}`}>
            {noSalaryColumn ? 'Chưa rõ cột nào là lương gộp (trước bảo hiểm và thuế). Hãy chọn ở ô “Cột lương gộp”.' : parsed.errors.length ? 'Chưa dòng nào tính được. Xem lý do từng dòng bên dưới.' : 'Dán danh sách để bắt đầu.'}
          </p>
        ) : (
          <>
            <div>
              <p className="eyebrow mb-1">Tổng chi của công ty</p>
              {/* Scales down so that a hundred-billion payroll still sits on one line at 320px */}
              <p className="font-data text-[clamp(1.25rem,6.4vw,1.875rem)] leading-tight font-semibold text-primary-700 break-words">
                {dong(total.cost)}
              </p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-primary-500 mt-2">
                <span className="stamp">Kỳ lương {monthLabel(month)}</span>
                <span>{formatNumber(lines.length)} người · vùng {REGIONS[region - 1]}</span>
              </p>
              {parsed.errors.length > 0 && (
                <p className="text-sm font-semibold text-seal mt-1">
                  {parsed.errors.length} dòng chưa tính, xem lý do bên dưới.
                </p>
              )}
              {parsed.truncated > 0 && (
                <p className="text-sm font-semibold text-seal mt-1">
                  Chỉ tính {MAX_ROWS} dòng đầu, còn {formatNumber(parsed.truncated)} dòng chưa tính.
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Row label="Tổng lương gộp" value={dong(total.gross)} />
              <Row label="Bảo hiểm người lao động" value={dong(total.insurance)} />
              <Row label="Thuế TNCN" value={dong(total.tax)} />
              <Row label="Tổng thực nhận" value={dong(total.net)} strong />
              <Row label="Công ty đóng thêm" value={dong(total.employer)} />
            </div>
            <p className="text-sm text-primary-600">
              So với tháng {monthLabel(previousMonth)}:{' '}
              {netChange === 0 && costChange === 0 ? (
                'không đổi.'
              ) : (
                <>
                  tổng thực nhận{' '}
                  {netChange === 0 ? <Delta value={0} /> : (
                    <span className={`whitespace-nowrap font-semibold font-data ${netChange > 0 ? 'text-rise' : 'text-seal'}`}>
                      {netChange > 0 ? '+' : '−'}{formatNumber(Math.abs(netChange))}
                    </span>
                  )}
                  , tổng chi của công ty <span className="font-data"><Delta value={costChange} /></span>.
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={copyTable} className={`${button} border-primary-600 bg-primary-600 text-white hover:bg-primary-700`}>
                {copy === 'done' ? 'Đã sao chép' : 'Sao chép bảng'}
              </button>
              <button type="button" onClick={downloadCsv} className={`${button} border-line bg-white text-primary-700 hover:bg-primary-50`}>
                Tải CSV
              </button>
            </div>
            {copy === 'failed' && <p className="text-sm text-seal">Không sao chép được. Hãy dùng nút Tải CSV.</p>}
          </>
        )
      }
    >
      {(parsed.errors.length > 0 || parsed.header !== undefined || parsed.totalRows.length > 0) && (
        <div className="text-sm">
          {parsed.header !== undefined && (
            <p className="text-primary-500 break-words">
              Dòng {parsed.header} là tiêu đề nên không tính: “{source[parsed.header - 1]?.trim().slice(0, 60)}”
            </p>
          )}
          {parsed.totalRows.length > 0 && (
            <p className="text-primary-500 break-words">
              Không tính như một người: {parsed.totalRows.map((n) => `dòng ${n} (${source[n - 1]?.split(/[\t;|]/).find((c) => /\p{L}{2}/u.test(c))?.trim() ?? 'không có tên'})`).join(', ')}. Nếu
              có người trong số này, hãy ghi đủ họ trước tên.
            </p>
          )}
          {parsed.errors.length > 0 && (
            <ul className="mt-1 max-h-48 overflow-y-auto divide-y divide-line" aria-label="Các dòng chưa tính" tabIndex={0}>
              {parsed.errors.map((e) => (
                <li key={e.line} className="py-1 break-words">
                  <span className="font-semibold text-seal">Dòng {e.line}: {e.message}.</span>{' '}
                  <span className="font-data text-xs text-primary-500">{source[e.line - 1]?.trim().slice(0, 60)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {lines.length > 0 && (
        <>
          {below > 0 && (
            <p className="text-sm text-seal">
              {below} người có lương gộp thấp hơn lương tối thiểu vùng {REGIONS[region - 1]} của tháng {monthLabel(month)} (
              {dong(minimumWage)}). Mức này áp dụng cho người làm đủ thời gian.
            </p>
          )}
          <p className="text-xs text-primary-400 lg:hidden">Vuốt bảng sang ngang để xem đủ cột.</p>
          <div className="max-h-[70vh] overflow-auto" role="region" aria-label="Bảng lương từng người" tabIndex={0}>
            <table className="w-full min-w-[720px] text-xs xl:text-sm">
              <caption className="sr-only">Bảng lương từng người, tháng {monthLabel(month)}, đơn vị đồng</caption>
              <thead className="sticky top-0 z-10 bg-white">
                {/* Rules are cell shadows: collapsed borders do not travel with sticky rows */}
                <tr className="text-primary-500 [&>*]:shadow-[inset_0_-2px_0_var(--ink-strong)]">
                  <th scope="col" className={`${th} !text-left max-sm:hidden`}>#</th>
                  <th scope="col" className={`${nameCell} !align-bottom font-semibold`}>Họ tên</th>
                  <th scope="col" className={`${th} text-primary-700`}>Thực nhận</th>
                  <th scope="col" className={th}>Lương gộp</th>
                  <th scope="col" className={th}><abbr title="Số người phụ thuộc" className="no-underline">NPT</abbr></th>
                  <th scope="col" className={th}>BH người lao động</th>
                  <th scope="col" className={th}>Thuế TNCN</th>
                  <th scope="col" className={th}>Công ty đóng</th>
                  <th scope="col" className={th}>Tổng chi công ty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-primary-600">
                {lines.map((l, i) => (
                  <tr key={l.line}>
                    <td className={`${td} !text-left text-primary-400 max-sm:hidden`}>{i + 1}</td>
                    <th scope="row" className={`${nameCell} font-medium text-primary-700`}>
                      <span className="block w-max max-w-[7.5rem] sm:max-w-[13rem] truncate" title={l.name}>{l.name}</span>
                      {l.belowMinimum && <span className="block text-xs font-normal text-seal">dưới tối thiểu vùng</span>}
                    </th>
                    <td className={`${td} font-semibold text-primary-700`}>{formatNumber(l.net)}</td>
                    <td className={td}>{formatNumber(l.gross)}</td>
                    <td className={td}>{l.dependents}</td>
                    <td className={td}>{formatNumber(l.insurance)}</td>
                    <td className={td}>{formatNumber(l.tax)}</td>
                    <td className={td}>{formatNumber(l.employer)}</td>
                    <td className={td}>{formatNumber(l.cost)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 z-10 bg-white font-semibold text-primary-700">
                <tr className="[&>*]:shadow-[inset_0_2px_0_var(--ink-strong),inset_0_-2px_0_var(--ink-strong)]">
                  <td className="max-sm:hidden" />
                  <th scope="row" className={`${nameCell} font-semibold`}>Tổng</th>
                  <td className={td}>{formatNumber(total.net)}</td>
                  <td className={td}>{formatNumber(total.gross)}</td>
                  <td />
                  <td className={td}>{formatNumber(total.insurance)}</td>
                  <td className={td}>{formatNumber(total.tax)}</td>
                  <td className={td}>{formatNumber(total.employer)}</td>
                  <td className={td}>{formatNumber(total.cost)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
      <p className="text-xs text-primary-500">
        Chưa tính phụ cấp miễn thuế, người thử việc hoặc không ký hợp đồng (khấu trừ 10%), người không cư trú. Lương gộp
        ở đây là phần chịu thuế.
      </p>
    </TaxCard>
  );
}
