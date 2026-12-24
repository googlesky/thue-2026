'use client';

// Ô nhập và khối hiển thị dùng chung cho sáu tab "Thuế khác"
import { Fragment, useId, useState, type ReactNode } from 'react';
import { formatDate, formatNumber } from '@/lib/taxCalculator';
import { parseCurrencyInput } from '@/utils/inputSanitizers';

const labelClass = 'block text-sm font-medium text-primary-600 mb-1';
const hintClass = 'text-xs text-primary-400 mt-1';

export const percent = (rate: number) => `${(rate * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
export const dong = (value: number) => `${formatNumber(value)} đ`;

export interface Milestone {
  label: string;
  date: Date;
}

/** "Hôm nay" và các mốc còn ở phía trước, tránh cột trùng hoặc ngược thời gian */
export const milestones = (today: Date, dates: Date[]): Milestone[] => [
  { label: 'Hôm nay', date: today },
  ...dates.filter((d) => d > today).map((date) => ({ label: formatDate(date), date })),
];

export function MoneyField({ label, value, onChange, max = 1e15, hint, placeholder }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
  hint?: ReactNode;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value ? formatNumber(value) : ''}
        placeholder={placeholder}
        onChange={(e) => onChange(parseCurrencyInput(e.target.value, { max }).value)}
        className="input-field font-data"
      />
      {hint && <p className={hintClass}>{hint}</p>}
    </div>
  );
}

// "72,5" và "72.5" là số thập phân; "1.500", "10.000" là hàng nghìn kiểu Việt Nam
function parseDecimal(raw: string): number {
  const s = raw.replace(/[^\d.,]/g, '');
  const normalized = s.includes(',')
    ? s.replace(/\./g, '').replace(',', '.')
    : /^\d*\.\d{0,2}$/.test(s) ? s : s.replace(/\./g, '');
  return Math.min(parseFloat(normalized) || 0, 1e12);
}

export function NumberField({ label, value, onChange, hint }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: ReactNode;
}) {
  const id = useId();
  // Giữ chuỗi đang gõ để "1," không bị mất dấu phẩy
  const [text, setText] = useState<string | null>(null);
  const shown = text !== null && parseDecimal(text) === value ? text : value ? String(value).replace('.', ',') : '';
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={shown}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^\d.,]/g, '');
          setText(raw);
          onChange(parseDecimal(raw));
        }}
        className="input-field font-data"
      />
      {hint && <p className={hintClass}>{hint}</p>}
    </div>
  );
}

export function SelectField({ label, value, onChange, children, hint }: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input-field">
        {children}
      </select>
      {hint && <p className={hintClass}>{hint}</p>}
    </div>
  );
}

/** Các lựa chọn từ một bảng nhãn { giá trị: nhãn } */
export const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>);

export function CheckField({ label, checked, onChange }: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 min-h-[44px] cursor-pointer text-sm text-primary-600">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="checkbox-touch flex-shrink-0 accent-primary-600"
      />
      <span>{label}</span>
    </label>
  );
}

export function Row({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`leader-row ${strong ? 'font-semibold text-primary-700' : 'text-primary-600'}`}>
      <span className="leader-label text-sm">{label}</span>
      <span className="leader-dots" aria-hidden />
      <span className={`font-data whitespace-nowrap ${strong ? 'text-base' : 'text-sm'}`}>{value}</span>
    </div>
  );
}

/** Số tiền chính của tab */
export function Headline({ label, value, note }: { label: string; value: number; note?: ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-1">{label}</p>
      <p className="font-data text-3xl font-semibold text-primary-700 break-words">{dong(value)}</p>
      {note && <p className="text-sm text-primary-500 mt-1">{note}</p>}
    </div>
  );
}

/** Chênh lệch số thuế: tăng (bất lợi) dùng seal, giảm (có lợi) dùng rise */
export function Delta({ value }: { value: number }) {
  if (value === 0) return <span className="text-primary-400">không đổi</span>;
  return (
    <span className={`whitespace-nowrap font-semibold ${value > 0 ? 'text-seal' : 'text-rise'}`}>
      {value > 0 ? '+' : '−'}{formatNumber(Math.abs(value))}
    </span>
  );
}

export function CompareTable({ caption, corner, columns, rows }: {
  caption: string;
  corner: string;
  columns: string[];
  rows: { label: string; cells: ReactNode[]; strong?: boolean }[];
}) {
  // Ba cột số: trên điện thoại nhãn nằm ở hàng riêng để số đủ chỗ
  const stack = columns.length === 3;
  const cell = 'py-2 pl-2 sm:pl-3 text-right align-top';
  const head = `py-2 pr-2 text-left align-top font-medium ${stack ? 'max-sm:sr-only sm:sticky sm:left-0 sm:bg-white' : 'sticky left-0 bg-white'}`;
  return (
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full text-[11px] sm:text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-primary-500">
            <th scope="col" className={head}>{corner}</th>
            {columns.map((c) => <th key={c} scope="col" className={`${cell} font-semibold`}>{c}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <Fragment key={row.label}>
              {stack && (
                <tr className="sm:hidden" aria-hidden>
                  <td colSpan={columns.length} className="pt-2 text-left font-medium text-primary-600">
                    {row.label}
                  </td>
                </tr>
              )}
              <tr
                className={`${stack ? 'max-sm:!border-t-0' : ''} ${row.strong ? 'font-semibold text-primary-700' : 'text-primary-600'}`}
              >
                <th scope="row" className={head}>{row.label}</th>
                {row.cells.map((value, i) => <td key={columns[i]} className={`${cell} font-data`}>{value}</td>)}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Sources({ items }: { items: string[] }) {
  return (
    <div className="mt-6 pt-4 border-t border-line">
      <p className="eyebrow mb-2">Căn cứ pháp lý</p>
      <ul className="text-xs text-primary-400 space-y-1">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

/** Khung chung: tiêu đề, lưới nhập và kết quả, khối so sánh, căn cứ */
export function TaxCard({ title, intro, form, result, sources, children }: {
  title: string;
  intro: string;
  form: ReactNode;
  result: ReactNode;
  sources: string[];
  children?: ReactNode;
}) {
  return (
    <div className="card p-4 sm:p-6">
      <h2 className="text-xl font-bold text-primary-700">{title}</h2>
      <p className="text-sm text-primary-500 mt-1 mb-5">{intro}</p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4 min-w-0">{form}</div>
        <div className="space-y-4 min-w-0 border-t border-line pt-5 lg:border-t-0 lg:pt-0 lg:border-l lg:pl-6" aria-live="polite">
          {result}
        </div>
      </div>
      {children && <div className="mt-6 pt-5 border-t border-line space-y-3">{children}</div>}
      <Sources items={sources} />
    </div>
  );
}
