// Thuế sử dụng đất phi nông nghiệp (VBHN 190/VBHN-VPQH). Mọi phép tính ghim ngày tường minh.
import assert from 'node:assert/strict';
import { calculateLandTax, compareLandPrices, LandTaxInput } from '@/lib/landTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const run = (input: Partial<LandTaxInput> & Pick<LandTaxInput, 'kind' | 'area' | 'pricePerM2'>) =>
  calculateLandTax({ quota: 0, relief: 'none', date: d(2027, 6, 1), ...input });

eq(run({ kind: 'residential', area: 100, quota: 120, pricePerM2: 10e6 }).tax, 300_000, 'đất ở trong hạn mức');
const big = { kind: 'residential' as const, area: 500, quota: 100, pricePerM2: 10e6 };
eq(run(big).tiers.map((t) => [t.area, t.tax]), [[100, 300_000], [300, 2_100_000], [100, 1_500_000]], 'ba bậc');
eq(run(big).tax, 3_900_000, 'tổng ba bậc');
const half = run({ ...big, relief: 'half' });
eq([half.relief, half.tax], [150_000, 3_750_000], 'giảm 50% phần trong hạn mức');
eq(run({ ...big, relief: 'exempt' }).tax, 3_600_000, 'miễn phần trong hạn mức');
eq(run({ kind: 'business', area: 1_000, pricePerM2: 10e6, relief: 'half' }).tax, 1_500_000, 'loại khác giảm toàn bộ');

const flat = { kind: 'apartment' as const, area: 70, pricePerM2: 30e6 };
const a1 = run({ ...flat, allocation: { landArea: 1_000, totalFloorArea: 14_000, basementArea: 0 } });
eq([Number(a1.taxableArea.toFixed(4)), a1.taxBeforeRelief, a1.tax, a1.belowMinimum], [5, 45_000, 0, true], 'chung cư không hầm');
eq(run({ ...flat, organization: true, allocation: { landArea: 1_000, totalFloorArea: 14_000, basementArea: 0 } }).tax, 45_000, 'tổ chức: không miễn khoản đến 50.000 đ');
eq(run({ kind: 'business', area: 100, pricePerM2: 1e6, relief: 'exempt', organization: true }).tax, 0, 'tổ chức thuộc diện miễn');
const a2 = run({ ...flat, allocation: { landArea: 1_000, totalFloorArea: 14_000, basementArea: 2_000 } });
eq([Number(a2.taxableArea.toFixed(4)), a2.taxBeforeRelief, a2.tax], [4.6667, 42_000, 0], 'chung cư có hầm');

const empty = { kind: 'abandoned' as const, area: 200, pricePerM2: 5e6, quota: 100 };
eq(run({ ...empty, date: d(2027, 6, 30) }).tax, 1_500_000, 'bỏ hoang 30/6/2027');
eq(run({ ...empty, date: d(2027, 7, 1) }).tax, 2_000_000, 'bỏ hoang 01/7/2027');
eq(run({ ...empty, kind: 'encroached' }).tiers.length, 1, 'lấn chiếm không hạn mức');
eq(run({ ...empty, kind: 'misuse' }).tax, 1_500_000, 'sai mục đích');

const cmp = compareLandPrices({ kind: 'residential', area: 100, quota: 120, relief: 'none', currentPrice: 10e6, newPrice: 25e6 });
eq([cmp.year2027.tax, cmp.year2028.tax, cmp.difference], [300_000, 750_000, 450_000], 'giá cũ và giá mới');

eq(run({ kind: 'business', area: -1, pricePerM2: 10e6 }).tax, 0, 'diện tích âm');
eq(run({ kind: 'business', area: 100, pricePerM2: NaN }).tax, 0, 'giá NaN');
eq(run({ ...flat }).taxableArea, 0, 'thiếu hệ số phân bổ');

console.log(`land-tax: ${n} ca đạt`);
