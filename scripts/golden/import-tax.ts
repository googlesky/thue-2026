// Thuế nhập khẩu (Luật 107/2016, NĐ 417/2026). Mọi phép tính ghim ngày tường minh.
import assert from 'node:assert/strict';
import { calculateImportTax, ImportTaxInput } from '@/lib/importTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const dec26 = d(2026, 12, 15), jan27 = d(2027, 1, 15), mar27 = d(2027, 3, 15);
const run = (customsValue: number, dutyRate: number, date: Date, extra: Partial<ImportTaxInput> = {}) =>
  calculateImportTax({ customsValue, dutyRate, date, vatReduced: true, channel: 'ecommerce', ...extra });
const pick = (r: ReturnType<typeof run>) => [r.duty, r.vat];

eq(pick(run(900_000, 0.2, dec26)), [0, 72_000], '900k 12/2026');
eq(pick(run(900_000, 0.2, jan27)), [0, 90_000], '900k 01/2027');
eq(pick(run(900_000, 0.2, mar27, { exemptedThisYear: 47_500_000 })), [180_000, 108_000], '900k hết hạn mức 48tr');
eq(run(900_000, 0.2, mar27, { exemptedThisYear: 47_100_000 }).duty, 0, '900k vừa đủ 48tr');
eq(run(1_500_000, 0.05, dec26).duty, 0, '1,5tr 12/2026: thuế đến 100k');
eq(run(1_500_000, 0.05, d(2027, 2, 28)).duty, 0, 'sàn TMĐT trước 01/3/2027');
eq(pick(run(1_500_000, 0.05, mar27)), [75_000, 157_500], '1,5tr 03/2027');
eq(run(1_500_000, 0.05, mar27, { channel: 'express' }).duty, 0, 'chuyển phát nhanh giữ quy tắc cũ');
eq(run(900_000, 0.2, dec26, { channel: 'standard' }).duty, 180_000, 'thông thường không miễn');

const car = run(500e6, 0.5, jan27, { channel: 'standard', exciseRate: 0.4, vatReduced: false });
eq([car.duty, car.excise, car.vat, car.totalTax, car.landedCost], [250e6, 300e6, 105e6, 655e6, 1_155e6], 'ô tô');
eq(run(10e6, 0, dec26, { channel: 'standard', exciseRate: 0.1 }).vatRate, 0.1, 'hàng TTĐB không giảm GTGT');
eq(run(10e6, 0, dec26, { channel: 'standard', environmentTax: 100_000 }).vat, 808_000, 'GTGT gồm BVMT');

eq(run(NaN, 0.2, mar27).totalTax, 0, 'trị giá NaN');
eq(run(-5, -1, mar27, { exciseRate: NaN, environmentTax: -1 }).totalTax, 0, 'đầu vào âm');

console.log(`import-tax: ${n} ca đạt`);
