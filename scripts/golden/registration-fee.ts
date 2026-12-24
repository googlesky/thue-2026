// Lệ phí trước bạ (NĐ 10/2022, 51/2025, 175/2025, 202/2026). Mọi phép tính ghim ngày tường minh.
import assert from 'node:assert/strict';
import { calculateRegistrationFee, RegistrationFeeInput } from '@/lib/registrationFeeCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const run = (input: Partial<RegistrationFeeInput> & Pick<RegistrationFeeInput, 'asset' | 'value'>) =>
  calculateRegistrationFee({ firstTime: true, date: d(2027, 6, 1), ...input });

eq(run({ asset: 'house-land', value: 3e9 }).fee, 15_000_000, 'nhà 3 tỷ');
const big = run({ asset: 'house-land', value: 120e9 });
eq([big.fee, big.uncappedFee, big.capped], [500_000_000, 600_000_000, true], 'nhà 120 tỷ chặn trần');
eq(run({ asset: 'car-9-seats', value: 700e6 }).fee, 70_000_000, 'ô tô 10%');
eq(run({ asset: 'car-9-seats', value: 700e6, carRate: 0.12 }).fee, 84_000_000, 'ô tô 12%');
eq(run({ asset: 'car-9-seats', value: 700e6, carRate: 0.5 }).rate, 0.15, 'kẹp trên');
eq(run({ asset: 'car-9-seats', value: 700e6, carRate: NaN }).rate, 0.1, 'mức NaN');
eq(run({ asset: 'pickup-cabin', value: 800e6 }).fee, 48_000_000, 'pick-up cabin kép');
for (const date of [d(2027, 2, 28), d(2027, 3, 1), d(2030, 12, 31)]) {
  const r = run({ asset: 'ev-9-seats', value: 800e6, date });
  eq([r.fee, r.exempt], [0, true], `xe điện ${date.toLocaleDateString('vi-VN')}`);
}
eq(run({ asset: 'ev-9-seats', value: 800e6, date: d(2031, 1, 1) }).fee, 80_000_000, 'xe điện 2031');
eq(run({ asset: 'ev-other', value: 800e6, date: d(2031, 1, 1) }).fee, 16_000_000, 'xe điện khác 2031');
eq(run({ asset: 'ev-9-seats', value: 500e6, firstTime: false }).fee, 10_000_000, 'xe điện cũ');
eq(run({ asset: 'motorbike', value: 60e6 }).fee, 1_200_000, 'xe máy');
eq(run({ asset: 'motorbike', value: 60e6, firstTime: false }).fee, 600_000, 'xe máy cũ');
const gift = run({ asset: 'house-land', value: 3e9, familyTransfer: true });
eq([gift.fee, gift.exempt], [0, true], 'tặng cho cha mẹ – con');
eq(run({ asset: 'motorbike', value: 60e6, familyTransfer: true }).fee, 1_200_000, 'familyTransfer chỉ cho nhà đất');
const nine = run({ asset: 'car-9-seats', value: 8e9 });
eq([nine.fee, nine.capped], [800_000_000, false], 'ô tô 9 chỗ không chặn');
eq(run({ asset: 'yacht', value: 80e9 }).fee, 800_000_000, 'du thuyền không chặn');
eq(run({ asset: 'vessel', value: 80e9 }).fee, 500_000_000, 'tàu thuyền chặn');
eq(run({ asset: 'gun', value: 10e6 }).fee, 200_000, 'súng');
eq(run({ asset: 'house-land', value: NaN }).fee, 0, 'giá trị NaN');
eq(run({ asset: 'car-9-seats', value: -1 }).fee, 0, 'giá trị âm');

console.log(`registration-fee: ${n} ca đạt`);
