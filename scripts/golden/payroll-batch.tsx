// Golden for the payroll-batch tool: parsing of pasted lists, engine totals (spec B 6.4, 6.5),
// spreadsheet formula injection, and an SSR smoke test. Passes on any clock.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { PayrollBatch } from '@/components/PayrollBatch';
import { csvCell } from '@/lib/exportUtils';
import { MAX_ROWS, SAMPLE, computePayroll, parsePayroll, payrollTable, payrollTsv } from '@/lib/payrollBatch';
import { formatNumber, type RegionType, lowInsuranceSalaryWarning } from '@/lib/taxCalculator';

// ---------- parsing ----------
const one = (input: string) => {
  const { rows, errors } = parsePayroll(input);
  assert.deepEqual(errors, [], `unexpected error for ${JSON.stringify(input)}`);
  assert.equal(rows.length, 1, `one row for ${JSON.stringify(input)}`);
  const { name, gross, dependents, insuranceSalary } = rows[0];
  return [name, gross, dependents, insuranceSalary];
};
const reads: [string, string, number, number, number?][] = [
  ['Nhân viên A; 30.000.000; 0', 'Nhân viên A', 30_000_000, 0],
  ['Nguyễn Văn B\t20,000,000\t1', 'Nguyễn Văn B', 20_000_000, 1],
  ['1\tTrần Thị C\t50000000\t2\t10000000', 'Trần Thị C', 50_000_000, 2, 10_000_000],
  ['30000000', 'Người 1', 30_000_000, 0],
  ['D; 30,000,000.00; 1', 'D', 30_000_000, 1],
  ['E; 30000000.00', 'E', 30_000_000, 0],
  ['E2; 30000000.00 đ', 'E2', 30_000_000, 0],
  ['E3; 30123456.789', 'E3', 30_123_456, 0],
  ['F; 30.000.000,50', 'F', 30_000_000, 0],
  ['F2; 5,500,000.123', 'F2', 5_500_000, 0],
  ['F3; 5.500.000,123', 'F3', 5_500_000, 0],
  ['G; 5.500.000 đ; 0', 'G', 5_500_000, 0],
  ['G2\t30.000.000 ₫\t1', 'G2', 30_000_000, 1],
  ['G3\t₫30,000,000\t1', 'G3', 30_000_000, 1],
  ['G4\t 30 000 000 VNĐ \t1.00', 'G4', 30_000_000, 1],
  ['Lê, Văn C\t30.000.000\t0\t\t\t', 'Lê, Văn C', 30_000_000, 0],
  // blank dependents cell must not shift the insurance salary into its place
  ['H\t30.000.000\t\t10.000.000', 'H', 30_000_000, 0, 10_000_000],
  // a dash in a nameless row (accounting format for zero) is not a name
  ['30.000.000\t-\t10.000.000', 'Người 1', 30_000_000, 0, 10_000_000],
  ['I; 30.000.000; -; 0', 'I', 30_000_000, 0],
  // text columns in front of the salary are ignored; a note after the three numbers too
  ['J\tKế toán\t30.000.000\t1\t0\tghi chú', 'J', 30_000_000, 1],
  ['K | 30.000.000 | 2', 'K', 30_000_000, 2],
];
for (const [input, name, gross, dependents, insurance] of reads) {
  assert.deepEqual(one(input), [name, gross, dependents, insurance], input);
}

// header, blank lines, CRLF: skipped header is reported, error line numbers are the real ones
const mixed = parsePayroll('Tên; Số tiền; Người\r\n\r\nA; 30.000.000\r\n\r\nH; abc\r\n10234; 30.000.000\r\nI; 30.000.000; 25\r\nK; 30.000.000; hai\r\nL; 99.000.000.000\r\nM; 30.000.000; 1,5\r\nN; 30tr\r\nO; 30.000.000; 0; x');
assert.equal(mixed.header, 1);
assert.deepEqual(mixed.rows.map((r) => [r.line, r.name]), [[3, 'A']]);
assert.deepEqual(mixed.errors.map((e) => e.line), [5, 6, 7, 8, 9, 10, 11, 12]);
assert.equal(mixed.errors[0].message, 'Không đọc được lương');
assert.equal(mixed.errors[1].message, 'Lương quá nhỏ, hãy kiểm tra thứ tự cột');
assert.equal(mixed.errors[2].message, 'Số người phụ thuộc quá lớn');
assert.match(mixed.errors[3].message, /người phụ thuộc/i);
assert.equal(mixed.errors[4].message, 'Lương quá lớn, hãy kiểm tra lại');
assert.match(mixed.errors[7].message, /đóng bảo hiểm/);
assert.equal(parsePayroll('A; 30.000.000').header, undefined);
assert.deepEqual(parsePayroll('  \n\n'), { rows: [], errors: [], truncated: 0, header: undefined, columns: undefined, totalRows: [] });

// A total row copied along with the list is not an employee; the surname "Tống" is
for (const label of ['Tổng', 'TỔNG CỘNG', 'Tổng cộng:', 'Cộng', 'Total', 'Tổng số', 'Tổng quỹ lương', 'Tổng cộng (2 người)', 'Cộng phòng Kế toán', '']) {
  const withTotal = parsePayroll(`A\t30.000.000\t0\nTống Văn B\t20.000.000\t0\n${label}\t50.000.000\t0`);
  assert.deepEqual([withTotal.rows.length, withTotal.totalRows, withTotal.errors.length], [2, [3], 0], label);
}
// Numbered lists put the label after an empty cell or a row number
assert.deepEqual(parsePayroll('1\tA\t30.000.000\n\tTổng cộng\t30.000.000').rows.map((r) => r.name), ['A']);
// Job titles are people, and a nameless salary that is not the sum of the others stays
for (const person of ['Tổng giám đốc', 'Cộng tác viên 1', '']) {
  assert.equal(parsePayroll(`A\t30.000.000\nB\t20.000.000\n${person}\t90.000.000`).rows.length, 3, person);
}
// Subtotals per department, then the grand total
assert.deepEqual(parsePayroll('A\t10.000.000\nB\t20.000.000\nCộng phòng 1\t30.000.000\nC\t40.000.000\nTổng\t70.000.000').totalRows, [3, 5]);
// The salary column is the same for the whole list: a blank or negative salary must not borrow the next number
for (const bad of ['B\t\t\t20.000.000', 'B\t-5.000.000\t0\t20.000.000', 'B\t(5.000.000)\t0\t20.000.000']) {
  const shifted = parsePayroll(`A\t30.000.000\t0\t\n${bad}\nC\t25.000.000\t0\t`);
  assert.deepEqual(shifted.rows.map((r) => r.name), ['A', 'C'], bad);
  assert.deepEqual(shifted.errors, [{ line: 2, message: 'Ô lương trống hoặc không phải số dương' }], bad);
}
// An extra column (allowance) shifts the dependents into the insurance salary: refused, never computed
for (const allowance of ['', '0']) {
  assert.match(parsePayroll(`A\t30.000.000\t${allowance}\t2`).errors[0].message, /thấp hơn mức tối thiểu 2\.530\.000 đ/);
}
assert.equal(one('A\t30.000.000\t0\t2.530.000')[3], 2_530_000);
// With a header row the columns are read by name, in any order, and the unused ones are named
const sheet = parsePayroll([
  'BẢNG LƯƠNG THÁNG 12/2026',
  'STT\tMã NV\tHọ và tên\tLương cơ bản\tPhụ cấp\tNPT\tLương đóng BHXH',
  '1\tNV01\tNguyễn Văn A\t30.000.000\t0\t2\t10.000.000',
  '2\tNV02\tTrần Thị B\t20.000.000\t\t0\t',
  '3\tNV03\tLê Văn C\t\t500.000\t1\t10.000.000',
  '\t\tTổng cộng\t50.000.000\t500.000\t3\t20.000.000',
].join('\n'));
assert.deepEqual(sheet.rows.map((r) => [r.name, r.gross, r.dependents, r.insuranceSalary]), [
  ['Nguyễn Văn A', 30_000_000, 2, 10_000_000],
  ['Trần Thị B', 20_000_000, 0, undefined],
]);
assert.deepEqual(sheet.errors, [{ line: 5, message: 'Ô lương trống hoặc không phải số dương' }]);
assert.deepEqual([sheet.header, sheet.totalRows], [2, [6]]);
assert.deepEqual(sheet.columns, { used: ['Họ và tên', 'Lương cơ bản', 'NPT', 'Lương đóng BHXH'], ignored: ['STT', 'Mã NV', 'Phụ cấp'] });
// The total pay column wins over the basic one; take-home pay is never read as gross
const wide = parsePayroll('Họ tên\tLương thực nhận\tLương cơ bản\tTổng thu nhập\tSố người phụ thuộc\nA\t26.000.000\t25.000.000\t30.000.000\t1');
assert.deepEqual(wide.rows.map((r) => [r.gross, r.dependents]), [[30_000_000, 1]]);
// A header without a salary column changes nothing
assert.equal(parsePayroll('Tên\tSố tiền\tGhi chú\nA\t30.000.000').rows[0].gross, 30_000_000);
// Phone and ID numbers keep their leading zero: not a salary
assert.deepEqual(one('A\t0912345678\t30.000.000\t1'), ['A', 30_000_000, 1, undefined]);
// Employee codes are not names, unless there is nothing else
assert.equal(one('NV001\tNguyễn Văn A\t30.000.000')[0], 'Nguyễn Văn A');
assert.equal(one('NV-01; 30.000.000')[0], 'NV-01');

const many = (n: number) => Array.from({ length: n }, (_, i) => `NV ${i + 1}\t30.000.000\t1`).join('\n');
const over = parsePayroll(many(MAX_ROWS + 3));
assert.deepEqual([MAX_ROWS, over.rows.length, over.truncated], [500, 500, 3]);
assert.equal(parsePayroll(many(MAX_ROWS)).truncated, 0);

// ---------- money (region I) ----------
const LIST = `${SAMPLE}\nE; 120.000.000; 2\nF; 40.000.000; 1; 10.000.000`;
const rows = parsePayroll(LIST).rows;
const months = [new Date(2026, 11, 15), new Date(2027, 0, 15), new Date(2027, 1, 15)];
const run = (month: Date, list = rows, unionFee = true, region: RegionType = 1) => computePayroll(list, { month, region, unionFee });

// [insurance, tax, net, employer, cost] for 12/2026, 01/2027, 02/2027
type M = [number, number, number, number, number];
const same = (dec: M, febEmployer: number, febCost: number): M[] => [dec, dec, [dec[0], dec[1], dec[2], febEmployer, febCost]];
const expected: M[][] = [
  same([3_150_000, 635_000, 26_215_000, 7_050_000, 37_050_000], 6_990_000, 36_990_000),
  same([2_100_000, 0, 17_900_000, 4_700_000, 24_700_000], 4_660_000, 24_660_000),
  same([5_250_000, 1_185_000, 43_565_000, 11_750_000, 61_750_000], 11_650_000, 61_650_000),
  same([577_500, 0, 4_922_500, 1_292_500, 6_792_500], 1_281_500, 6_781_500),
  [
    [5_869_000, 16_369_300, 97_761_700, 12_447_000, 132_447_000],
    [5_947_000, 16_345_900, 97_707_100, 12_525_000, 132_525_000],
    [5_947_000, 16_345_900, 97_707_100, 12_423_800, 132_423_800],
  ],
  same([1_050_000, 1_225_000, 37_725_000, 2_350_000, 42_350_000], 2_330_000, 42_330_000),
];
months.forEach((month, m) => {
  const { lines, total } = run(month);
  lines.forEach((l, i) => {
    assert.deepEqual([l.insurance, l.tax, l.net, l.employer, l.cost], expected[i][m], `row ${l.name} month ${m}`);
    assert.equal(l.net, l.gross - l.insurance - l.tax);
    assert.equal(l.cost, l.gross + l.employer);
  });
  for (const key of ['gross', 'insurance', 'tax', 'net', 'employer', 'cost'] as const) {
    assert.equal(total[key], lines.reduce((sum, l) => sum + l[key], 0), `total ${key}`);
  }
});

const sample = parsePayroll(SAMPLE).rows;
const totals = (month: Date, unionFee = true) => Object.values(run(month, sample, unionFee).total);
// gross, insurance, tax, net, employer, cost
assert.deepEqual(totals(months[0]), [105_500_000, 11_077_500, 1_820_000, 92_602_500, 24_792_500, 130_292_500]);
assert.deepEqual(totals(months[1]), totals(months[0]));
assert.deepEqual(totals(months[2]), [105_500_000, 11_077_500, 1_820_000, 92_602_500, 24_581_500, 130_081_500]);
assert.deepEqual(totals(months[0], false).slice(4), [22_682_500, 128_182_500]);
assert.deepEqual(totals(months[2], false).slice(4), [22_471_500, 127_971_500]);
const flagged = (month: Date) => run(month, sample).lines.filter((l) => l.belowMinimum).map((l) => l.name);
assert.deepEqual(flagged(months[0]), []);
assert.deepEqual(flagged(months[1]), ['Nhân viên D']);
assert.equal(run(months[1]).minimumWage, 5_700_000);

// The single-person tools warn below the same floor
assert.match(lowInsuranceSalaryWarning(2_529_999) ?? '', /2\.530\.000 đ/);
assert.equal(lowInsuranceSalaryWarning('2530000'), null);
assert.equal(lowInsuranceSalaryWarning(''), null);
assert.equal(lowInsuranceSalaryWarning(undefined), null);

// ---------- copy and CSV ----------
const evil = run(months[0], parsePayroll('=HYPERLINK("x")\t30.000.000\n+cmd\t30000000\n-2+3 x\t30000000\n@a\t30000000\n"quoted\t30000000').rows);
const table = payrollTable(evil.lines, evil.total);
assert.deepEqual(table.headers, ['STT', 'Họ tên', 'Lương gộp', 'Số người phụ thuộc', 'Lương đóng bảo hiểm', 'Bảo hiểm người lao động', 'Thuế TNCN', 'Thực nhận', 'Công ty đóng', 'Tổng chi công ty']);
assert.equal(table.rows.length, 6);
assert.equal(table.rows[5]['Họ tên'], 'Tổng');
for (const row of table.rows) assert.ok(!/^"[=+\-@]/.test(csvCell(row['Họ tên'])), 'CSV formula');
// Our own copied table can be pasted back
const again = run(months[0], sample);
assert.deepEqual(run(months[0], parsePayroll(payrollTsv(payrollTable(again.lines, again.total))).rows).total, again.total);
const tsv = payrollTsv(table).split('\n').map((line) => line.split('\t'));
assert.equal(tsv.length, 7);
for (const cells of tsv) {
  assert.equal(cells.length, 10);
  for (const cell of cells) assert.ok(!/^[=+\-@"]/.test(cell), `TSV formula: ${cell}`);
}
assert.deepEqual(tsv[1].slice(2), ['30000000', '0', '', '3150000', '635000', '26215000', '7050000', '37050000']);
assert.equal(payrollTsv({ headers: ['a'], rows: [{ a: 'x\ty\nz' }] }), 'a\nx y z');

// ---------- speed ----------
const bulk = many(200);
const started = performance.now();
const { lines: bulkLines } = run(months[1], parsePayroll(bulk).rows);
const ms = performance.now() - started;
assert.equal(bulkLines.length, 200);
assert.ok(ms < 500, `200 rows took ${ms.toFixed(0)} ms`);

// ---------- SSR ----------
const today = new Date();
const now = computePayroll(sample, { month: new Date(today.getFullYear(), today.getMonth(), 15), region: 1, unionFee: true });
const html = renderToString(<PayrollBatch />).replace(/<!-- -->/g, '');
for (const value of [now.total.net, now.total.cost, now.total.tax]) assert.ok(html.includes(formatNumber(value)), `missing ${formatNumber(value)}`);
assert.equal(html.includes('dưới tối thiểu vùng'), now.lines.some((l) => l.belowMinimum));
assert.ok(!/\p{Extended_Pictographic}/u.test(html), 'no emoji');
for (const [, tag, attrs] of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
  if (attrs.includes('type="checkbox"')) continue;
  const id = attrs.match(/\bid="([^"]+)"/)?.[1];
  assert.ok(id && html.includes(`for="${id}"`), `${tag} without label`);
}
assert.match(html, /<label[^>]*><input type="checkbox"/);
assert.match(html, /<caption class="sr-only">/);
assert.ok(!/hiện hành|hiện nay|năm nay|năm sau|mới nhất|đang áp dụng|sắp/i.test(html), 'stale wording');

console.log(`payroll-batch: OK, 200 rows in ${ms.toFixed(1)} ms`);
