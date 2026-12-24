// Đồng hồ giả lập cho golden test: dời "bây giờ" đến GOLDEN_NOW (giờ địa phương), đồng hồ vẫn chạy.
// Cách dùng: GOLDEN_NOW=2027-02-15T09:00 npm run test:golden
// run.mjs tự nạp file này bằng --import khi có biến môi trường GOLDEN_NOW.
const base = process.env.GOLDEN_NOW;
if (base) {
  const Real = Date, off = new Real(base).getTime() - Real.now();
  if (Number.isNaN(off)) throw new Error(`GOLDEN_NOW không hợp lệ: ${base}`);
  globalThis.Date = class extends Real {
    constructor(...a) { a.length ? super(...a) : super(Real.now() + off); }
    static now() { return Real.now() + off; }
  };
}
