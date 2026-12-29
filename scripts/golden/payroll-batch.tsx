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
for (const header of ['Một; Hai; Ba', 'Họ tên; Lương gộp; NPT']) {
  const mixed = parsePayroll(`${header}\r\n\r\nA; 30.000.000\r\n\r\nH; abc\r\n10234; 30.000.000\r\nI; 30.000.000; 25\r\nK; 30.000.000; hai\r\nL; 99.000.000.000\r\nM; 30.000.000; 1,5\r\nN; 30tr\r\nO; 30.000.000; 0; 7`);
  assert.equal(mixed.header, 1);
  // 10234 is a badge number in the name column; the salary column is the same for the whole list
  assert.deepEqual(mixed.rows.map((r) => [r.line, r.name, r.gross]), [[3, 'A', 30_000_000], [6, '10234', 30_000_000]], header);
  assert.deepEqual(mixed.errors.map((e) => e.line), [5, 7, 8, 9, 10, 11, 12], header);
  assert.equal(mixed.errors[0].message, 'Không đọc được lương');
  assert.equal(mixed.errors[1].message, 'Số người phụ thuộc quá lớn');
  assert.match(mixed.errors[2].message, /người phụ thuộc/i);
  assert.equal(mixed.errors[3].message, 'Lương quá lớn, hãy kiểm tra lại');
}
assert.equal(parsePayroll('A; 30.000').errors[0].message, 'Lương quá nhỏ, hãy kiểm tra cột lương và đơn vị tính');
assert.equal(parsePayroll('A; 30.000.000').header, undefined);
assert.deepEqual(parsePayroll('  \n\n'), {
  rows: [], errors: [], truncated: 0, header: undefined, columns: [], mapping: { name: -1, gross: -1, dependents: -1, insurance: -1 }, otherPay: undefined, totalRows: [],
});

// A total row copied along with the list is not an employee; the surname "Tống" is
for (const label of ['Tổng', 'TỔNG CỘNG', 'Tổng cộng:', 'Cộng', 'Total', 'Tổng số', 'Tổng quỹ lương', 'Tổng cộng (2 người)', 'Cộng phòng Kế toán', '']) {
  const withTotal = parsePayroll(`A\t30.000.000\t0\nTống Văn B\t20.000.000\t0\n${label}\t50.000.000\t0`);
  assert.deepEqual([withTotal.rows.length, withTotal.totalRows, withTotal.errors.length], [2, [3], 0], label);
}
// Numbered lists put the label after an empty cell or a row number
assert.deepEqual(parsePayroll('1\tA\t30.000.000\n\tTổng cộng\t30.000.000').rows.map((r) => r.name), ['A']);
// Job titles are people. A nameless salary in a list of names is reported: person or total, only the user knows
assert.deepEqual(parsePayroll('A\t30.000.000\nB\t20.000.000\n\t90.000.000').errors, [{ line: 3, message: 'Không có tên nên chưa tính. Nếu là một người, hãy thêm tên' }]);
for (const person of ['Tổng giám đốc', 'Cộng tác viên 1']) {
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
assert.deepEqual(sheet.mapping, { name: 2, gross: 3, dependents: 5, insurance: 6 });
assert.deepEqual(sheet.columns[3], { label: 'Lương cơ bản', sample: '30.000.000' });
// Real sheets, [name, gross, dependents, insurance salary] of the only employee
const real: [string, string, unknown[]][] = [
  ['upper case', 'STT\tHỌ VÀ TÊN\tLƯƠNG CƠ BẢN\tSỐ NGƯỜI PHỤ THUỘC\tLƯƠNG ĐÓNG BHXH\n1\tA\t30.000.000\t2\t10.000.000', ['A', 30_000_000, 2, 10_000_000]],
  ['units', 'Họ và tên\tMức lương (VNĐ/tháng)\tNPT (người)\nA\t30.000.000\t1', ['A', 30_000_000, 1, undefined]],
  ['deduction amount is not a head count', 'Họ tên\tLương\tGiảm trừ NPT\tSố NPT\nA\t30.000.000\t12.400.000\t2', ['A', 30_000_000, 2, undefined]],
  ['contribution is not the insurance salary', 'Họ tên\tLương\tNPT\tMức đóng BHXH\nA\t30.000.000\t0\t3.150.000', ['A', 30_000_000, 0, undefined]],
  ['pay after insurance is not either', 'Họ tên\tLương\tLương sau bảo hiểm\nA\t30.000.000\t26.850.000', ['A', 30_000_000, 0, undefined]],
  ['income after deductions is not gross', 'Họ tên\tTổng thu nhập tính thuế\tLương cơ bản\nA\t11.350.000\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['an advance is not gross', 'Họ tên\tTạm ứng lương\tLương tháng\nA\t5.000.000\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['days are not pay', 'Họ tên\tSố ngày tính lương\tLương thực tế\nA\t26\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['13th month', 'Họ tên\tLương tháng 13\tLương tháng 12/2026\nA\t15.000.000\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['department is not the name', 'Mã NV\tTên phòng ban\tHọ và tên\tLương\n1\tKế toán\tA\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['line break inside a header cell', 'STT\t"Mã\nNV"\tHọ tên\tLương CB\tTổng lương\n1\tNV01\tA\t20.000.000\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['merged header over two rows', 'STT\tHọ tên\tLương cơ bản\tPhụ cấp\t\tTổng lương\tNPT\n\t\t\tĂn trưa\tLương trách nhiệm\t\t\n1\tA\t20.000.000\t1.000.000\t9.000.000\t30.000.000\t1', ['A', 30_000_000, 1, undefined]],
  ['pay split under a merged header', 'STT\tHọ và tên\tLương\t\t\tNPT\n\t\tCơ bản\tPhụ cấp\tTổng\t\n1\tA\t20.000.000\t10.000.000\t30.000.000\t1', ['A', 30_000_000, 1, undefined]],
  ['title row, three header rows, numbered columns', 'BẢNG LƯƠNG T12/2026\t\t\t\t\nSTT\tHọ và tên\tThu nhập\t\tSố người phụ thuộc\n\t\tLương gộp\tTrong đó\t\n\t\t\tLương CB\t\n(1)\t(2)\t(3)\t(4)\t(5)\n1\tA\t30.000.000\t20.000.000\t1', ['A', 30_000_000, 1, undefined]],
  ['grand total column', 'Họ và tên\tLương cơ bản\tPhụ cấp\tTổng cộng\tSố người PT\tThực lĩnh\nA\t15.000.000\t15.000.000\t30.000.000\t1\t26.850.000', ['A', 30_000_000, 1, undefined]],
  ['half a month worked', 'Họ và tên\tLương cơ bản\tNgày công\tLương thực tế\nA\t26.000.000\t13\t13.000.000', ['A', 13_000_000, 0, undefined]],
  ['taxable income wins', 'Tên NV\tTổng thu nhập\tThu nhập miễn thuế\tTổng thu nhập chịu thuế\tSố NPT\nA\t32.000.000\t2.000.000\t30.000.000\t1', ['A', 30_000_000, 1, undefined]],
  ['insurance salary in brackets', 'Họ và tên\tLương cơ bản (đóng BHXH)\tPhụ cấp\tTổng thu nhập\nA\t10.000.000\t20.000.000\t30.000.000', ['A', 30_000_000, 0, 10_000_000]],
  ['not contributing', 'Họ và tên\tLương\tLương đóng BHXH\nA\t30.000.000\t0', ['A', 30_000_000, 0, 0]],
  ['accounting format', 'Họ và tên\tLương gộp\tNPT\tLương đóng BHXH\nA\t 30.000.000 ₫ \t–\t -   ₫ ', ['A', 30_000_000, 0, undefined]],
  ['name in the last column', 'Lương gộp\tNPT\tHọ và tên\n30.000.000\t1\tA', ['A', 30_000_000, 1, undefined]],
  ['day numbers in the header', 'STT\tHọ và tên\t1\t2\t3\tNgày công\tLương gộp\n1\tA\t8\t8\t8\t3\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['name over two columns', 'STT\tHọ và tên\t\tLương\n1\tNguyễn Văn\tAn\t30.000.000', ['Nguyễn Văn An', 30_000_000, 0, undefined]],
  ['department called Tổng hợp', 'Bộ phận\tHọ và tên\tLương\nTổng hợp\tA\t30.000.000', ['A', 30_000_000, 0, undefined]],
  ['English', 'No\tName\tGross salary\tDependents\n1\tA\tVND 30,000,000\t1', ['A', 30_000_000, 1, undefined]],
];
for (const [what, text, expected] of real) {
  assert.deepEqual(parsePayroll(text).rows.map((r) => [r.name, r.gross, r.dependents, r.insuranceSalary]), [expected], what);
}
// Line numbers stay those of the pasted text after a wrapped cell; an employee without numbers is reported, not dropped
assert.deepEqual(parsePayroll('"Họ\ntên"\tLương\nA\t\nB\t30.000.000').errors, [{ line: 3, message: 'Không đọc được lương' }]);
// A row number that the header does not have
assert.deepEqual(parsePayroll('Họ tên\tLương\tNPT\n1\tA\t30.000.000\t2').rows, []);
// Subtotals, department rows, lines under the total and signatures are not people
const names = (text: string) => parsePayroll(text).rows.map((r) => r.name);
assert.deepEqual(names('Phòng ban\tHọ và tên\tLương gộp\nKế toán\tA\t30.000.000\nKế toán\tB\t20.000.000\nKế toán Total\t\t50.000.000\nKho\tC\t15.000.000\nGrand Total\t\t65.000.000'), ['A', 'B', 'C']);
assert.deepEqual(names('STT\tHọ và tên\tLương gộp\nI\tPhòng Kế toán\t30.000.000\n1\tA\t30.000.000\n\tTổng cộng\t30.000.000\n\tĐã tạm ứng\t10.000.000\n\tCòn phải trả\t20.000.000\n\tNgười lập biểu\t'), ['A']);
// A quote mark meaning "same as above" must not swallow the next line
assert.deepEqual(names('A\t30.000.000\t1\t\tKho\nB\t20.000.000\t0\t\t"\nC\t15.000.000\t0\t\t"\nD\t12.000.000\t0\t\tKho'), ['A', 'B', 'C', 'D']);
// A misspelt amount is refused, and never replaced by the number next to it
for (const typo of ['30.000.0000', '30.00.000', '30tr', '#N/A']) {
  for (const header of ['', 'Họ tên; Lương; NPT; Lương đóng BHXH\n']) assert.deepEqual(names(`${header}A; ${typo}; ; 10.000.000`), [], typo);
}
// Tables side by side, or a second one with other columns, are reported
assert.match(parsePayroll('Họ tên\tLương\t\tHọ tên\tLương\nA\t10.000.000\t\tB\t20.000.000').errors[0].message, /hai cột họ tên/);
const second = parsePayroll('Họ tên\tLương\nA\t30.000.000\nHọ tên\tPhụ cấp\tLương\nB\t5.000.000\t20.000.000');
assert.deepEqual([second.rows.map((r) => r.name), second.errors.map((e) => e.line)], [['A'], [4]]);

// An employee without a salary is reported, never taken for a header; the rows below still count
for (const text of [
  'Họ tên\tChức vụ\tLương\tNPT\nA\tTrưởng phòng\t30.000.000\t1\nB\tNhân viên\t\t\nC\tNhân viên\t20.000.000\t0',
  'STT\tHọ tên\tLương\tNPT\tGhi chú\n1\tA\t30.000.000\t1\t\n2\tB\t\t0\tNghỉ không lương\n3\tC\t20.000.000\t0\t',
  'Họ tên; Lương; NPT\nA; 30.000.000; 1\nLương Văn B; 30tr; 0\nC; 20.000.000; 0',
  'Họ tên\tLương\tNPT\nTổng cộng\t50.000.000\t\nA\t30.000.000\t1\nB\t#N/A\t\nC\t20.000.000\t0',
]) assert.deepEqual([names(text), parsePayroll(text).errors.length], [['A', 'C'], 1], text);
assert.deepEqual(parsePayroll('Lương Minh Hạnh\tNhân viên\t-\nB\tNhân viên\t30.000.000').errors.map((e) => e.line), [1]);
// A header repeated on the next page; a title row with two cells; units on a second header row
assert.deepEqual(names('Họ tên\tLương\t\n\tCơ bản\tTổng\nA\t10.000.000\t30.000.000\nHọ tên\tLương\t\n\tCơ bản\tTổng\nB\t10.000.000\t20.000.000'), ['A', 'B']);
assert.equal(parsePayroll('BẢNG LƯƠNG\t\t\tTháng 12/2026\nSTT\tHọ và tên\tSố tài khoản\tMức lương\n1\tA\t1023456789\t30.000.000').rows[0].gross, 30_000_000);
assert.equal(parsePayroll('Họ tên\tLương\tNPT\n\t(đồng)\t(người)\nA\t30.000.000\t2').rows[0].dependents, 2);
// The allowance for dependents is money; a department row under a Roman number is a subtotal
assert.equal(parsePayroll('Họ tên\tLương\tCác khoản giảm trừ khác\tSố NPT\nA\t40.000.000\t0\t2').rows[0].dependents, 2);
assert.deepEqual(names('STT\tHọ và tên\tLương\nI\tKế toán\t50.000.000\n1\tA\t30.000.000\n2\tB\t20.000.000'), ['A', 'B']);
// One amount typed in the dependents column spoils its own row, not the column
const slipped = parsePayroll('Họ tên\tLương\tPhụ cấp\tNPT\nA\t30.000.000\t0\t2\nB\t\t\t20.000.000\nC\t20.000.000\t0\t0');
assert.deepEqual([slipped.rows.map((r) => [r.name, r.dependents]), slipped.errors.map((e) => e.line)], [[['A', 2], ['C', 0]], [3]]);
// Names that look like labels are people when the row is numbered; otherwise they are listed as left out
for (const name of ['Ban Mai', 'Tổng Văn A', 'Cộng Hòa', 'Phòng Văn B', 'TC']) {
  assert.deepEqual(names(`STT\tHọ tên\tLương\n1\t${name}\t30.000.000`), [name]);
  assert.deepEqual(parsePayroll(`Họ tên\tLương\n${name}\t30.000.000\nA\t20.000.000`).totalRows, [2]);
  if (name === 'Ban Mai') assert.deepEqual(names(`Họ tên\tLương\nNguyễn ${name}\t30.000.000`), [`Nguyễn ${name}`]);
}

// Random sheets with known answers: columns shuffled, noise added. Every employee must come back exactly
let seed = 2027;
const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
const oneOf = <T,>(list: T[]) => list[random(list.length)];
const dots = (n: number) => formatNumber(n);
for (let run = 0; run < 1500; run++) {
  const staff = Array.from({ length: 1 + random(6) }, (_, i) => {
    const gross = (6 + random(90)) * 1_000_000 + random(1000) * 1000;
    return { name: `${oneOf(['Nguyễn', 'Lương', 'Đỗ', 'Giàng', 'Tô'])} ${oneOf(['Văn', 'Thị', 'Ban'])} ${oneOf(['An', 'Bình', 'Công', 'Phòng'])} ${i}`, gross, dependents: random(4), insurance: 3_000_000 + random(3) * 1_000_000 };
  });
  type Person = (typeof staff)[number];
  const all: [string, (p: Person, i: number) => string][] = [
    [oneOf(['Họ và tên', 'Họ tên', 'Tên NV', 'HỌ VÀ TÊN', 'Tên nhân viên']), (p) => p.name],
    [oneOf(['Lương gộp', 'Tổng thu nhập', 'Tổng lương', 'Lương gross (VNĐ)', 'Tổng thu nhập chịu thuế', 'Tổng cộng']), (p) => dots(p.gross)],
    [oneOf(['NPT', 'Số NPT', 'Số người phụ thuộc', 'Người phụ thuộc', 'Số người PT']), (p) => String(p.dependents)],
    [oneOf(['Lương đóng BHXH', 'Mức lương đóng BHXH', 'Lương đóng bảo hiểm']), (p) => dots(p.insurance)],
  ];
  const extras: typeof all = [
    ['STT', (_, i) => String(i + 1)], ['Mã NV', (_, i) => `NV${i + 1}`], ['Phòng ban', () => oneOf(['Kế toán', 'Tổng hợp', 'Ban giám đốc'])],
    ['Chức vụ', () => oneOf(['Nhân viên', 'Tổng giám đốc', ''])], ['Ngày công', () => '26'], ['Lương cơ bản', (p) => dots(p.gross - 1_000_000)],
    ['Phụ cấp', () => oneOf(['1.000.000', ''])], ['Thực lĩnh', (p) => dots(p.gross - 500_000)], ['Thuế TNCN', () => '0'], ['Mức đóng BHXH', () => '3.150.000'],
    ['Số tài khoản', () => '1023456789'], ['Giảm trừ gia cảnh', () => '15.500.000'], ['Ghi chú', () => oneOf(['', 'Nghỉ không lương 1 ngày', 'thử việc'])],
  ];
  const noise = extras.filter(() => random(2) === 0);
  const cols = [...all, ...noise].map((c) => [random(1000), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  const sheetText = [cols.map(([label]) => label), ...staff.map((p, i) => cols.map(([, value]) => value(p, i)))].map((row) => row.join('\t')).join('\n');
  const got = parsePayroll(sheetText);
  assert.deepEqual(got.rows.map((r) => [r.name, r.gross, r.dependents, r.insuranceSalary]), staff.map((p) => [p.name, p.gross, p.dependents, p.insurance]), sheetText);
  assert.deepEqual([got.errors, got.totalRows, got.otherPay], [[], [], undefined], sheetText);
  // One damaged cell may lose its own row, with a reason, but never change anyone else
  if (staff.length < 2) continue;
  const row = random(staff.length);
  const column = cols.findIndex(([label]) => label === oneOf(all)[0]);
  if (column < 0) continue;
  const lines = sheetText.split('\n').map((l) => l.split('\t'));
  lines[row + 1][column] = oneOf(['', '#N/A', '30tr', '20.000.000', 'x', '-5.000.000', '0', '30.000.0000']);
  const damaged = lines.map((l) => l.join('\t')).join('\n');
  const left = parsePayroll(damaged);
  const others = left.rows.filter((r) => r.line !== row + 2).map((r) => [r.name, r.gross, r.dependents, r.insuranceSalary]);
  assert.deepEqual(others, staff.filter((_, i) => i !== row).map((p) => [p.name, p.gross, p.dependents, p.insurance]), damaged);
  assert.ok([...left.rows, ...left.errors].some((r) => r.line === row + 2) || left.totalRows.includes(row + 2), `row lost: ${damaged}`);
}

// ---------- choosing the columns ----------
// Pay that is not gross, or more numbers than we can name: nothing is computed until the user picks
for (const text of ['Họ và tên\tLương (NET)\tNPT\nA\t30.000.000\t1', 'Họ tên\tThực lĩnh\nA\t30.000.000', 'A\t20.000.000\t\t28.000.000\t1']) {
  const asked = parsePayroll(text);
  assert.deepEqual([asked.mapping.gross, asked.rows, asked.errors], [-1, [], []], text);
}
const chosen = parsePayroll('A\t20.000.000\t\t28.000.000\t1', { gross: 3, dependents: 4 });
assert.deepEqual(chosen.rows.map((r) => [r.name, r.gross, r.dependents, r.insuranceSalary]), [['A', 28_000_000, 1, undefined]]);
// A larger unused pay column is pointed out, and goes away once chosen
const twoMonths = 'Họ tên\tLương tháng 11\tLương tháng 12\nA\t20.000.000\t30.000.000';
assert.deepEqual([parsePayroll(twoMonths).mapping.gross, parsePayroll(twoMonths).otherPay], [1, 2]);
assert.deepEqual([parsePayroll(twoMonths, { gross: 2 }).rows[0].gross, parsePayroll(twoMonths, { gross: 2 }).otherPay], [30_000_000, undefined]);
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
