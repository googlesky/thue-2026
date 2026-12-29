// Payroll for a pasted list of employees. No tax or insurance formula lives here: each row goes
// through the engine once, amounts are rounded per row so that the columns add up to the totals.
import type { ExcelRow } from '@/lib/exportUtils';
import {
  BASE_SALARY_2026,
  DEFAULT_INSURANCE_OPTIONS,
  formatNumber,
  getFullEmployerCostResult,
  getRegionalMinimumWages,
  type RegionType,
} from '@/lib/taxCalculator';
import { MAX_MONTHLY_INCOME, parseCurrencyInput } from '@/utils/inputSanitizers';

export const MAX_ROWS = 500;
const MIN_GROSS = 100_000;
const MAX_DEPENDENTS = 20;

export const SAMPLE = `Nhân viên A; 30.000.000; 0
Nhân viên B; 20.000.000; 1
Nhân viên C; 50.000.000; 2
Nhân viên D; 5.500.000; 0`;

export interface PayrollRow { line: number; name: string; gross: number; dependents: number; insuranceSalary?: number }
export interface PayrollParse {
  rows: PayrollRow[];
  errors: { line: number; message: string }[];
  /** valid rows left out because of MAX_ROWS */
  truncated: number;
  /** line taken as the column header, so that the screen can say it was not counted */
  header?: number;
  /** header names, when the columns were read by name */
  columns?: { used: string[]; ignored: string[] };
  /** lines taken as total rows of the pasted table, not counted either */
  totalRows: number[];
}

// "Tổng giám đốc" and "Cộng tác viên" are people
const TOTAL_LABEL = /^(tổng(?!\s+(giám|quản|biên|thư|phụ|điều))|cộng(?!\s+(tác|sự))|total)(?!\p{L})/iu;
const EMPLOYEE_CODE = /^[a-zđ]{1,6}[-_./]?\d+$/i;

/** Digits of a money cell without its currency unit, or null when the cell is not a number */
function numeric(cell: string): string | null {
  const bare = cell.replace(/\s/g, '').replace(/^₫/, '').replace(/(đ|₫|d|vnd|vnđ|đồng)$/i, '');
  // A leading zero means a phone or ID number
  return /^[\d.,]*\d[\d.,]*$/.test(bare) && !/^0\d/.test(bare) ? bare : null;
}

// Spreadsheets hand over fractions ("30000000.00", "30123456.789", "5,500,000.123"): a separator used
// once after four or more digits, before one or two digits, or after another separator is a decimal mark
const amount = (bare: string) =>
  parseCurrencyInput(
    bare.replace(/^(\d+)\.\d{1,2}$/, '$1').replace(/^(\d{4,})[.,]\d+$/, '$1').replace(/^([\d.]*\.\d+),\d*$|^([\d,]*,\d+)\.\d*$/, '$1$2'),
  ).value;

/** Column positions from a header row, or null when no salary column is recognised */
function readHeader(cells: string[]) {
  const find = (...patterns: RegExp[]) => {
    for (const pattern of patterns) {
      const at = cells.findIndex((c) => pattern.test(c));
      if (at >= 0) return at;
    }
    return -1;
  };
  const at = {
    name: find(/họ.*tên|^tên/i, /^nhân viên/i),
    // Not take-home pay, not the insurance salary, not the 13th month
    gross: find(
      /^(?!.*(net|thực|bảo hiểm|bh|13)).*(gộp|gross|tổng (lương|thu nhập))/i,
      /^(?!.*(net|thực|bảo hiểm|bh|13)).*lương/i,
    ),
    dependents: find(/npt|số.*phụ thuộc/i, /phụ thuộc/i),
    insurance: find(/(lương|mức).*(bảo hiểm|bh)/i),
  };
  return at.gross < 0 ? null : at;
}

export function parsePayroll(text: string): PayrollParse {
  const parsed: PayrollParse = { rows: [], errors: [], truncated: 0, header: undefined, columns: undefined, totalRows: [] };
  const lines = text.normalize('NFC').split(/\r\n?|\n/).flatMap((raw, index) => {
    if (!raw.trim()) return [];
    // Commas and spaces are never separators: they belong to amounts and names
    const cells = raw.split(raw.includes('\t') ? '\t' : /[;|]/).map((c) => c.trim());
    const nameAt = cells.findIndex((c) => c !== '' && c !== '-' && numeric(c) === null);
    const start = cells.findIndex((c, i) => i > nameAt && numeric(c) !== null);
    return [{ line: index + 1, cells, nameAt, start, isTotal: nameAt >= 0 && TOTAL_LABEL.test(cells[nameAt]) }];
  });

  // Lines above the first number are titles; the last of them may name the columns
  const firstRow = lines.findIndex((l) => l.start >= 0);
  const header = lines[firstRow - 1];
  const at = header && readHeader(header.cells);
  if (at) {
    const used = [at.name, at.gross, at.dependents, at.insurance].filter((i) => i >= 0);
    parsed.header = header.line;
    parsed.columns = { used: used.map((i) => header.cells[i]), ignored: header.cells.filter((c, i) => c && !used.includes(i)) };
  }

  // Without names, the salary sits in the most common column, the leftmost when tied
  const votes = new Map<number, number>();
  for (const l of lines) if (l.start >= 0 && !l.isTotal) votes.set(l.start, (votes.get(l.start) ?? 0) + 1);
  const salaryColumn = [...votes].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;

  let named = true; // every row so far has a name
  let sum = 0; // salaries since the last total row
  lines.forEach(({ line, cells, nameAt, start: guess, isTotal }, index) => {
    if (at && index < firstRow) return;
    const fail = (message: string) => void parsed.errors.push({ line, message });
    const skipTotal = () => {
      parsed.totalRows.push(line);
      sum = 0;
    };
    if (isTotal) return skipTotal();
    if (guess < 0) {
      if (index === 0) parsed.header = line;
      else fail('Không đọc được lương');
      return;
    }
    // Without a header, columns are positional from the salary on. An empty cell or "-" means "not given"
    const start = at ? at.gross : guess;
    const [gross, dependents, insurance] = [start, at ? at.dependents : start + 1, at ? at.insurance : start + 2]
      .map((i) => (cells[i] === '-' ? '' : cells[i] ?? ''));
    if (start > salaryColumn && !at || numeric(gross) === null) return fail('Ô lương trống hoặc không phải số dương');
    const value = amount(numeric(gross)!);
    if (value < MIN_GROSS) return fail('Lương quá nhỏ, hãy kiểm tra thứ tự cột');
    if (value > MAX_MONTHLY_INCOME) return fail('Lương quá lớn, hãy kiểm tra lại');
    if (dependents && !/^\d+([.,]0+)?$/.test(dependents)) return fail('Số người phụ thuộc phải là số nguyên');
    const people = parseInt(dependents, 10) || 0;
    if (people > MAX_DEPENDENTS) return fail('Số người phụ thuộc quá lớn');
    if (insurance && numeric(insurance) === null) return fail('Không đọc được lương đóng bảo hiểm');
    const declared = insurance ? amount(numeric(insurance)!) : 0;
    if (declared > MAX_MONTHLY_INCOME) return fail('Lương đóng bảo hiểm quá lớn');
    // Social Insurance Law 41/2024 Article 31.1.đ: never below the reference level
    if (declared && declared < BASE_SALARY_2026)
      return fail(`Lương đóng bảo hiểm thấp hơn mức tối thiểu ${formatNumber(BASE_SALARY_2026)} đ, hãy kiểm tra thứ tự cột`);

    const ownName = at && at.name >= 0 ? cells[at.name] : '';
    const hasName = !!ownName || (nameAt >= 0 && nameAt < start);
    // A total row without a label: nameless in a named list, and exactly the sum of the rows above
    if (!hasName && named && parsed.rows.length > 1 && value === sum) return skipTotal();
    named &&= hasName;
    sum += value;

    if (parsed.rows.length >= MAX_ROWS) {
      parsed.truncated++;
      return;
    }
    parsed.rows.push({
      line,
      name: hasName
        ? ownName || cells.slice(nameAt, start).find((c) => c && c !== '-' && !EMPLOYEE_CODE.test(c)) || cells[nameAt]
        : `Người ${parsed.rows.length + 1}`,
      gross: value,
      dependents: people,
      insuranceSalary: declared || undefined,
    });
  });

  return parsed;
}

export interface PayrollLine extends PayrollRow { insurance: number; tax: number; net: number; employer: number; cost: number; belowMinimum: boolean }
export interface PayrollTotals { gross: number; insurance: number; tax: number; net: number; employer: number; cost: number }

export function computePayroll(
  rows: PayrollRow[],
  { month, region, unionFee }: { month: Date; region: RegionType; unionFee: boolean },
): { lines: PayrollLine[]; total: PayrollTotals; minimumWage: number } {
  const minimumWage = getRegionalMinimumWages(month)[region].wage;
  const total: PayrollTotals = { gross: 0, insurance: 0, tax: 0, net: 0, employer: 0, cost: 0 };

  const lines = rows.map((row) => {
    const result = getFullEmployerCostResult({
      grossIncome: row.gross,
      declaredSalary: row.insuranceSalary,
      dependents: row.dependents,
      region,
      insuranceOptions: DEFAULT_INSURANCE_OPTIONS,
      includeUnionFee: unionFee,
      calculationDate: month,
    });
    const insurance = Math.round(result.employeeInsurance.total);
    const tax = Math.round(result.employeeTax);
    const employer = Math.round(result.employerInsurance.total);
    const line: PayrollLine = {
      ...row,
      insurance,
      tax,
      net: row.gross - insurance - tax,
      employer,
      cost: row.gross + employer,
      belowMinimum: row.gross < minimumWage,
    };
    for (const key of Object.keys(total) as (keyof PayrollTotals)[]) total[key] += line[key];
    return line;
  });

  return { lines, total, minimumWage };
}

const HEADERS = ['STT', 'Họ tên', 'Lương gộp', 'Số người phụ thuộc', 'Lương đóng bảo hiểm', 'Bảo hiểm người lao động', 'Thuế TNCN', 'Thực nhận', 'Công ty đóng', 'Tổng chi công ty'];

/** Rows keyed by header (the shape exportToCSV reads); the last row holds the totals */
export function payrollTable(lines: PayrollLine[], total: PayrollTotals): { headers: string[]; rows: ExcelRow[] } {
  const toRow = (values: (string | number)[]): ExcelRow => Object.fromEntries(HEADERS.map((h, i) => [h, values[i]]));
  return {
    headers: HEADERS,
    rows: [
      ...lines.map((l, i) => toRow([i + 1, l.name, l.gross, l.dependents, l.insuranceSalary ?? '', l.insurance, l.tax, l.net, l.employer, l.cost])),
      toRow(['', 'Tổng', total.gross, '', '', total.insurance, total.tax, total.net, total.employer, total.cost]),
    ],
  };
}

// One cell per column when pasted into a spreadsheet; text must not turn into a formula
// (= + - @) or open a quoted field (")
function tsvCell(value: string | number | undefined): string {
  if (typeof value !== 'string') return String(value ?? '');
  const text = value.replace(/[\t\r\n]+/g, ' ').trim();
  return /^[=+\-@"]/.test(text) ? `'${text}` : text;
}

export function payrollTsv({ headers, rows }: { headers: string[]; rows: ExcelRow[] }): string {
  return [headers, ...rows.map((row) => headers.map((h) => row[h]))].map((cells) => cells.map(tsvCell).join('\t')).join('\n');
}
