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
const MIN_GROSS = 1_000_000; // below it: a day rate, or a sheet in thousands
const MAX_DEPENDENTS = 20;

export const SAMPLE = `Nhân viên A; 30.000.000; 0
Nhân viên B; 20.000.000; 1
Nhân viên C; 50.000.000; 2
Nhân viên D; 5.500.000; 0`;

export interface PayrollRow { line: number; name: string; gross: number; dependents: number; insuranceSalary?: number }
export type Field = 'name' | 'gross' | 'dependents' | 'insurance';
/** Column index of each field, -1 when the list does not have it */
export type Mapping = Record<Field, number>;
export interface PayrollParse {
  rows: PayrollRow[];
  errors: { line: number; message: string }[];
  /** valid rows left out because of MAX_ROWS */
  truncated: number;
  /** line taken as the column header, so that the screen can say it was not counted */
  header?: number;
  /** every column with its header (empty without one) and first value, for the person to check or change the mapping */
  columns: { label: string; sample: string }[];
  mapping: Mapping;
  /** an unused pay column with other amounts, to point out until the person chooses the salary column */
  otherPay?: number;
  /** lines taken as total rows of the pasted table, not counted either */
  totalRows: number[];
}

const TOTAL =
  /^(tổng|cộng)$|^(tổng|cộng)\s*([:(\d]|(cộng|số|phụ(?! trách)|lương|tiền|quỹ|thu nhập|tn|chi|toàn|tháng|kỳ|trang|phòng|bộ phận|bp|khối|công ty|nhóm|tổ|đội|ban)(?!\p{L}))|^t\.?\s?cộng|^(grand |sub ?)?total:?$|\stotal$/iu;
// Not people either, unless the row has a serial number or an employee code. "Tổng giám đốc" and "Cộng tác viên" are people
const NOT_A_NAME =
  /^(?!tổng (giám|quản|biên|thư|phụ|điều|đài)|cộng (tác|sự))(tổng|cộng|tc|trung bình|bình quân|trang trước|mang sang|chuyển (sang|khoản)|tiền mặt|đã|còn|tạm ứng|phải (trả|nộp)|số tiền|bằng chữ|tháng|chênh lệch|toàn|thuế|bhxh|bhyt|bhtn|bảo hiểm|kpcđ|hưởng lương|phòng|bộ phận|ban|tổ|khối|chi nhánh|nhóm|đội|xưởng|phân xưởng|p\.|bp|vp|cn)(?!\p{L})/iu;
const EMPLOYEE_CODE = /^[a-zđ]{1,6}[-_./]?\d+$/i;

/** Digits of a money cell without its currency unit, or null when the cell is not a number */
function numeric(cell: string): string | null {
  const unit = /^(vnđ|vnd|₫|đ)\s*|\s*(vnđ|vnd|₫|đồng|đ|d)$/gi;
  const trimmed = cell.trim().replace(unit, '');
  const bare = /^\d{1,3}(\s\d{3})+([.,]\d+)?$/.test(trimmed) ? trimmed.replace(/\s/g, '') : trimmed;
  if (/^0\d/.test(bare)) return null; // a phone or ID number
  // Groups of digits must be thousands: "30.000.0000" is a typo
  return /^(\d+([.,]\d+)?|\d{1,3}(\.\d{3})+(,\d*)?|\d{1,3}(,\d{3})+(\.\d*)?)$/.test(bare) ? bare : null;
}

// Spreadsheets hand over fractions ("30000000.00", "30123456.789", "5,500,000.123"): a separator used
// once after four or more digits, before one or two digits, or after another separator is a decimal mark
const amount = (bare: string) =>
  parseCurrencyInput(
    bare.replace(/^(\d+)\.\d{1,2}$/, '$1').replace(/^(\d{4,})[.,]\d+$/, '$1').replace(/^([\d.]*\.\d+),\d*$|^([\d,]*,\d+)\.\d*$/, '$1$2'),
  ).value;
/** Meant as an amount but not readable as one: "30tr", "#N/A", "30.000.0000" */
const MISSPELT = /^#|^\d.*(\d\s?(tr|k|m)|\d[.,]?\d{3})|^\d+\s?(tr|k|m)/i;
const isPay = (cell = '') => numeric(cell) !== null && amount(numeric(cell)!) >= MIN_GROSS;

interface Line { line: number; cells: string[] }

function readLines(text: string): Line[] {
  // Excel quotes a cell that holds a line break: keep its row in one piece, and the line numbers right
  const source = text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/(^|[\t\n])"((?:[^"\t]|"")*)"(?=[\t\n]|$)/g, (_, before, cell) => before + cell.replace(/""/g, '"').replace(/\n/g, '\v'));
  let line = 0;
  return source.split('\n').flatMap((raw) => {
    const at = line + 1;
    line += raw.split('\v').length;
    if (!raw.trim()) return [];
    // Commas and spaces are never separators: they belong to amounts and names
    const cells = raw.split(raw.includes('\t') ? '\t' : /[;|]/).map((c) => c.replace(/\v/g, ' ').trim());
    // The accounting format shows zero as a dash
    return [{ line: at, cells: cells.map((c) => (/^[-–—]\s*(₫|đ|vnđ|vnd)?$/i.test(c) ? '' : c)) }];
  });
}

const NAME = /^(họ.*|tên( nv| nhân viên| người lao động| nlđ)?|nhân viên|người lao động|nlđ|(full |employee )?name|employee|row labels)$/;
const SURNAME = /^(nguyễn|trần|lê|phạm|hoàng|huỳnh|phan|vũ|võ|đặng|bùi|đỗ|hồ|ngô|dương|lý)\s/i;
// What a pay column can be called, the closest to gross taxable pay first
const GROSS = [
  /chịu thuế/,
  /(lương|thu nhập).* (tổng( cộng| số)?|cộng)$/,
  /^tổng (thu nhập|tn)/,
  /gộp|gross/,
  /^tổng (tiền |mức )?lương/,
  /^(tổng( cộng| số| tiền| số tiền)?|cộng|thành tiền|total)$/,
  /lương.*(thực tế|theo công)|tiền công|lương tháng \d/,
  /lương|salary/,
  /thu nhập|^(số )?tiền$/,
];
const NOT_GROSS = /nhận|lĩnh|lãnh|(^|\P{L})net(\P{L}|$)|bh|bảo hiểm|trừ|13|tính thuế|sau thuế|miễn thuế|không chịu|chi phí|công ty|ngày|giờ|năm|quý|hour|day|year/u;
const PART_OF_PAY = /ứng|thưởng|phụ cấp|tăng ca|làm thêm|trách nhiệm|hiệu quả|năng suất|kpi/;
const OTHER_LABEL = /^(stt|tt|số tt|no|mã.*|ghi chú|phòng ban|bộ phận|chức vụ|thực (nhận|lĩnh|lãnh)|(các khoản )?phụ cấp.*|thưởng.*|.*bhxh.*|(số )?ngày công|thuế tncn|net.*)$/;
/** Agreed pay, not what was earned in the month */
const AGREED = /cơ bản|\bcb\b|hợp đồng|hđ|chính|cứng|mức lương|thỏa thuận|thoả thuận/;
const DEPENDENTS = [/^(số|sl|tổng số).*(npt|phụ thuộc|người pt|gtgc|giảm trừ|con$)/, /^(npt|người phụ thuộc|người pt)/, /npt|phụ thuộc|người pt|gtgc|giảm trừ gia cảnh|dependent/];
const clean = (label: string) =>
  label.toLowerCase().replace(/vnđ|vnd|[()*:]/g, ' ').replace(/\s+/g, ' ').replace(/ năm \d{4}| trước .*$/g, '').replace('theo ngày công', 'theo công').trim();
const isGross = (label: string) => !NOT_GROSS.test(label) && (!PART_OF_PAY.test(label) || /^tổng .*( và | gồm |\+)/.test(label));
const isLabel = (cell: string) => {
  const label = clean(cell);
  // "Lương Văn B" is a person
  if (label.length > 40 || /^bảng|^lương (?!cơ|cb|chính|cứng|tháng|t\d|hợp|hđ|thực|theo|thỏa|thoả|gộp|gross|net|đóng|bh|bảo|ngày|giờ|thời|khoán|sản|kỳ|sau|trước|tổng)\p{L}/u.test(label)) return false;
  return [NAME, ...GROSS, ...DEPENDENTS, OTHER_LABEL].some((l) => l.test(label));
};
const isHeader = ({ cells }: Line) => !cells.some((c) => isPay(c) || MISSPELT.test(c)) && cells.filter((c) => c && isLabel(c)).length > 1;

/** Labels of a header that may span several rows with merged cells, and where its last row is */
function readHeader(lines: Line[]) {
  const first = lines.findIndex(isHeader);
  if (first < 0) return null;
  let labels = lines[first].cells.map((c) => (c ? [c] : []));
  const nameAt = labels.findIndex((l) => NAME.test(clean(l[0] ?? '')));
  let last = first;
  for (const { cells } of lines.slice(first + 1)) {
    const filled = cells.filter(Boolean);
    // "(1) (2) (3)" or "A B 1 2" under the labels
    const numbering = filled.length > 2 && filled.every((c) => /^\(?(\d{1,2}|[a-z])\)?(\s?=.*)?$/i.test(c));
    if (!numbering && (cells[nameAt] || filled.length === 0 || (filled.length === 1 && NOT_A_NAME.test(filled[0])) || filled.some((c) => numeric(c) !== null || c.startsWith('#')))) break;
    last++;
    if (numbering) continue;
    // A blank cell belongs to the merged cell on its left
    const above = labels;
    labels = cells.map((c, i) => (c ? [...((above[i]?.length ? above[i] : above.slice(0, i).findLast((l) => l.length)) ?? []), c] : above[i] ?? []));
  }
  return { first, last, labels, rows: lines.slice(first, last + 1).map((l) => l.cells.join('\t').trim()) };
}

export function parsePayroll(text: string, picked: Partial<Mapping> = {}): PayrollParse {
  const lines = readLines(text);
  const header = readHeader(lines);
  const labels = header?.labels ?? [];
  // Without a known header, a first line without a number is a title, unless it has a name or a misspelt salary
  const untitled = !header && lines.length > 1 && !lines[0].cells.some((c) => numeric(c) !== null || MISSPELT.test(c) || SURNAME.test(c) || /^\p{Lu}\p{Ll}*( \p{Lu}\p{Ll}*){1,4}$/u.test(c));
  const data = lines.slice(header ? header.last + 1 : untitled ? 1 : 0);
  // The header repeated on the next page, or the one of a second table: it shares labels with the first
  const words = new Set(header?.rows.join('\t').split('\t').filter(Boolean));
  const isNextHeader = ({ cells }: Line) =>
    !!header && !cells.some((c) => isPay(c) || MISSPELT.test(c)) && cells.filter((c) => c && words.has(c) && isLabel(c)).length > 1;
  const next = data.findIndex(isNextHeader);
  const nameHint = labels.findIndex((l) => NAME.test(clean(l.at(-1) ?? '')));
  /** A total, a department or a footer line. A blank name leaves only the label of a total, in any column */
  const notPerson = (cells: string[], nameAt: number) => {
    const at = nameAt >= 0 && cells[nameAt] ? nameAt : cells.findIndex((c) => c && numeric(c) === null);
    if (at < 0) return false;
    if (at !== nameAt && nameAt >= 0) return cells.some((c) => TOTAL.test(c));
    const before = cells.slice(0, at);
    if (TOTAL.test(cells[at]) || before.some((c) => /^([IVX]{1,5}|[A-H])\.?$/.test(c))) return true;
    return NOT_A_NAME.test(cells[at]) && !before.some((c) => /^\d{1,4}\.?$/.test(c) || EMPLOYEE_CODE.test(c));
  };
  const people = (next < 0 ? data : data.slice(0, next)).filter(({ cells }) => cells.some((c) => numeric(c) !== null) && !notPerson(cells, nameHint));

  const width = Math.max(labels.length, ...lines.map((l) => l.cells.length), 0);
  const columns = Array.from({ length: width }, (_, i) => ({
    label: (labels[i] ?? []).join(' / '),
    sample: people.find((l) => l.cells[i])?.cells[i] ?? '',
  }));
  const full = labels.map((l) => l.map(clean).join(' '));
  const leaf = labels.map((l) => clean(l.at(-1) ?? ''));
  const holds = (i: number, test: (cell: string) => boolean) => people.some((l) => l.cells[i] && test(l.cells[i]));

  const guess: Mapping = { name: -1, gross: -1, dependents: -1, insurance: -1 };
  /** The first column of names left of `end`: a surname, else any text that is not an employee code */
  const findName = (end: number) => {
    const texts = columns.map((_, i) => i).filter((i) => i < end && holds(i, (c) => numeric(c) === null));
    return texts.find((i) => holds(i, (c) => SURNAME.test(c))) ?? texts.find((i) => holds(i, (c) => numeric(c) === null && !EMPLOYEE_CODE.test(c))) ?? texts[0] ?? -1;
  };
  if (header) {
    // A label is a guess: the column must also hold the right kind of value
    guess.name = labels.findIndex((l, i) => NAME.test(clean(l.at(-1) ?? '')) && !/npt|phụ thuộc/.test(full[i]) && (!people.length || holds(i, (c) => numeric(c) === null)));
    for (const check of [(c: string) => isPay(c) || MISSPELT.test(c), () => true]) {
      for (const names of [leaf, full]) {
        for (const pattern of GROSS) {
          if (guess.gross < 0) guess.gross = names.findIndex((l, i) => pattern.test(l) && isGross(full[i]) && holds(i, check));
        }
      }
    }
    if (guess.name < 0) guess.name = findName(guess.gross);
    // The tax allowance for dependents is money, often zero. One amount typed under a head count only spoils its row
    const isMoney = (i: number, label: string) => {
      const filled = people.filter((l) => l.cells[i]);
      const pay = filled.filter((l) => isPay(l.cells[i])).length;
      return /giảm trừ|gtgc/.test(label) ? pay > 0 : pay * 2 > filled.length;
    };
    for (const names of [leaf, full]) {
      for (const pattern of DEPENDENTS) {
        if (guess.dependents < 0) guess.dependents = names.findIndex((l, i) => pattern.test(l) && !/tên|mst|mã|tiền|khác|bản thân/.test(l) && !isMoney(i, l));
      }
    }
    guess.insurance = full.findIndex((l) => /(lương|căn cứ).*(bh|bảo hiểm)|insurance salary/.test(l) && !/trừ|sau|trước|không|trích|nghỉ|hưởng|%/.test(l));
  } else {
    // By position: the salary is the most common first number after a name, the leftmost when tied
    const votes = new Map<number, number>();
    // A phone number without its leading zero, or an account number, in front of the salary
    const isId = (i: number) => !holds(i, (c) => !/^([35789]\d{8}|\d{10,})$/.test(c)) && people.some((l) => l.cells.slice(i + 1).some(isPay));
    const ids = columns.map((_, i) => isId(i));
    for (const { cells } of people) {
      const nameAt = cells.findIndex((c) => c !== '' && numeric(c) === null);
      const start = cells.findIndex((c, i) => i > nameAt && numeric(c) !== null && !ids[i]);
      if (start >= 0) votes.set(start, (votes.get(start) ?? 0) + 1);
    }
    guess.gross = [...votes].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? -1;
    guess.name = findName(guess.gross);
    // More numbers than salary, dependents and insurance salary: which is which is not ours to guess
    if (people.some((l) => l.cells.some((c, i) => i > guess.gross + 2 && numeric(c) !== null))) guess.gross = -1;
    else if (guess.gross >= 0) [guess.dependents, guess.insurance] = [guess.gross + 1, guess.gross + 2].map((i) => (i < width ? i : -1));
  }
  const mapping = { ...guess, ...picked };
  const parsed: PayrollParse = {
    rows: [], errors: [], truncated: 0, header: header ? lines[header.first].line : untitled ? lines[0].line : undefined, columns, mapping, otherPay: undefined, totalRows: [],
  };
  if (mapping.gross < 0 && people.length) return parsed;
  for (const l of lines.slice(0, header?.first ?? 0)) {
    if (l.cells.some(isPay)) parsed.errors.push({ line: l.line, message: 'Nằm trên dòng tiêu đề nên chưa tính' });
  }

  // A name split over two columns: "Họ đệm | Tên", or one merged header cell
  let nameEnd = mapping.name + 1;
  while (header && mapping.name >= 0 && nameEnd < labels.length && (full[nameEnd] === 'tên' || (full[nameEnd] === '' && !holds(nameEnd, (c) => !/^\p{Lu}\p{Ll}*( \p{Lu}\p{Ll}*)?$/u.test(c))))) nameEnd++;
  const nameOf = (cells: string[]) => (mapping.name < 0 ? '' : cells.slice(mapping.name, nameEnd).filter(Boolean).join(' '));
  const named = people.some((l) => nameOf(l.cells));
  if (full.filter((l) => /^họ.*tên/.test(l)).length > 1)
    parsed.errors.push({ line: parsed.header!, message: 'Có hai cột họ tên, chỉ đọc bảng bên trái. Hãy dán từng bảng' });

  let sum = 0; // salaries since the last total row
  let all = 0;
  let other = false; // below the header of a second, different table
  // Below the last total there may be a date and signatures, unless more people follow
  const lastTotal = data.findLast((l) => notPerson(l.cells, mapping.name))?.line ?? Infinity;
  const footer = data.some((l) => l.line > lastTotal && isPay(l.cells[mapping.gross])) ? Infinity : lastTotal;
  for (const { line, cells } of data) {
    const fail = (message: string) => void parsed.errors.push({ line, message });
    const own = nameOf(cells);
    const empty = !cells.some((c) => numeric(c) !== null);
    if (isNextHeader({ line, cells })) {
      other = !header!.rows.includes(cells.join('\t').trim());
      continue;
    }
    if (notPerson(cells, mapping.name)) {
      if (!empty) parsed.totalRows.push(line);
      sum = 0;
      continue;
    }
    if (other) {
      fail('Bảng thứ hai có cột khác bảng đầu, hãy dán riêng');
      continue;
    }
    if (empty) {
      if (line < footer || cells.some((c) => MISSPELT.test(c))) fail('Không đọc được lương');
      continue;
    }
    // A longer row may carry a note, but a number there means that the columns are shifted
    if (header && cells.some((c, i) => c && i >= labels.length && (numeric(c) !== null || numeric(own) !== null))) {
      fail('Dòng có nhiều ô hơn dòng tiêu đề');
      continue;
    }
    const cell = (field: Field) => cells[mapping[field]] ?? '';
    const gross = numeric(cell('gross'));
    // Without a header, an unreadable salary must not borrow the next number
    const skipped = !header && cells.slice(mapping.name + 1, mapping.gross).some((c) => numeric(c) === null && MISSPELT.test(c) && !/^0\d/.test(c));
    if (gross === null || skipped) {
      fail('Ô lương trống hoặc không phải số dương');
      continue;
    }
    const value = amount(gross);
    if (!own && named) {
      // A total row without a label is the sum of the rows above, give or take the fractions dropped per row
      if (parsed.rows.length > 1 && [sum, all].some((total) => Math.abs(value - total) <= parsed.rows.length)) {
        parsed.totalRows.push(line);
        sum = 0;
      } else fail('Không có tên nên chưa tính. Nếu là một người, hãy thêm tên');
      continue;
    }
    const people = cell('dependents').replace(/\s*người$/i, '');
    const insurance = cell('insurance');
    const declared = insurance ? numeric(insurance) : null;
    const salary = declared === null ? 0 : amount(declared);
    const problem =
      value < MIN_GROSS ? 'Lương quá nhỏ, hãy kiểm tra cột lương và đơn vị tính'
      : value > MAX_MONTHLY_INCOME ? 'Lương quá lớn, hãy kiểm tra lại'
      : people && !/^\d+([.,]0+)?$/.test(people) ? 'Số người phụ thuộc phải là số nguyên'
      : parseInt(people, 10) > MAX_DEPENDENTS ? 'Số người phụ thuộc quá lớn'
      : insurance && declared === null ? 'Không đọc được lương đóng bảo hiểm'
      : salary > MAX_MONTHLY_INCOME ? 'Lương đóng bảo hiểm quá lớn'
      // Social Insurance Law 41/2024 Article 31.1.đ: never below the reference level
      : salary && salary < BASE_SALARY_2026
        ? `Lương đóng bảo hiểm thấp hơn mức tối thiểu ${formatNumber(BASE_SALARY_2026)} đ, hãy kiểm tra thứ tự cột`
      : null;
    if (problem) {
      fail(problem);
      continue;
    }
    sum += value;
    all += value;
    if (parsed.rows.length >= MAX_ROWS) {
      parsed.truncated++;
      continue;
    }
    parsed.rows.push({
      line,
      name: own || `Người ${parsed.rows.length + 1}`,
      gross: value,
      dependents: parseInt(people, 10) || 0,
      // Zero under an insurance salary header means "does not contribute"; in a plain list it is a blank
      insuranceSalary: salary || (header && declared !== null ? 0 : undefined),
    });
  }

  // Another pay column that is larger for someone, or that differs from an agreed salary: maybe the one to use
  const byLine = new Map(data.map((l) => [l.line, l.cells]));
  const agreed = AGREED.test(full[mapping.gross] ?? '');
  const otherPay = full.findIndex((l, i) =>
    i !== mapping.gross && !(AGREED.test(l) && !agreed) && (GROSS.some((g) => g.test(l) || g.test(leaf[i]))) && isGross(l) &&
    parsed.rows.some((r) => {
      const cell = byLine.get(r.line)![i];
      return isPay(cell) && (amount(numeric(cell)!) > r.gross || (agreed && amount(numeric(cell)!) !== r.gross));
    }));
  if (otherPay >= 0 && picked.gross === undefined) parsed.otherPay = otherPay;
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
