/**
 * Hạn nộp hồ sơ khai thuế, nộp thuế dùng chung (mọi ngày theo giờ local, 00:00).
 * - Hạn (NĐ 252/2026/NĐ-CP Điều 10): khai tháng = ngày 20 tháng sau; khai quý = ngày cuối cùng
 *   của tháng đầu quý sau; quyết toán của tổ chức = cuối tháng 3; cá nhân tự quyết toán TNCN
 *   = cuối tháng 4. Hạn nộp thuế = hạn nộp hồ sơ khai thuế.
 * - Hạn trùng ngày nghỉ → ngày làm việc liền kề sau ngày nghỉ đó (NĐ 252/2026 Điều 3.7).
 * - Tiền chậm nộp tính từ ngày tiếp theo ngày cuối cùng của thời hạn đến ngày liền kề trước
 *   ngày nộp tiền (NĐ 252/2026 Điều 26.1.a).
 */

// Ngày nghỉ lễ, Tết (khu vực doanh nghiệp, Bộ luật Lao động) rơi vào ngày thường; thứ Bảy, Chủ nhật tự loại.
// ponytail: bảng nhập tay từ 2024 (hạn trước đó chỉ dời thứ Bảy, Chủ nhật), phải bổ sung hằng năm theo thông báo lịch nghỉ; năm sau bảng
// tính đủ ngày lễ dương lịch và nghỉ bù, chưa có Tết, Giỗ Tổ (âm lịch) và ngày hoán đổi.
const HOLIDAYS = new Set([
  // 2024, 2025: cho tiền chậm nộp và tờ khai của các kỳ cũ
  '2024-01-01', '2024-02-08', '2024-02-09', '2024-02-12', '2024-02-13', '2024-02-14',
  '2024-04-18', '2024-04-29', '2024-04-30', '2024-05-01', '2024-09-02', '2024-09-03',
  '2025-01-01', '2025-01-27', '2025-01-28', '2025-01-29', '2025-01-30', '2025-01-31',
  '2025-04-07', '2025-04-30', '2025-05-01', '2025-05-02', '2025-09-01', '2025-09-02',
  '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20',
  '2026-04-27', '2026-04-30', '2026-05-01', '2026-09-01', '2026-09-02',
  // Ngày Văn hóa Việt Nam 24/11 (NQ 28/2026/QH16)
  '2026-11-24',
  // 2027 (TB 11483/TB-BNV ngày 09/10/2026; NQ 28/2026/QH16)
  '2027-01-01', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10',
  '2027-04-16', '2027-04-30', '2027-05-03', '2027-09-02', '2027-09-03', '2027-11-24',
]);

/** Năm cuối cùng có lịch nghỉ chính thức trong bảng; hạn rơi vào năm sau đó là dự kiến. */
export const HOLIDAYS_OFFICIAL_UNTIL = 2027;

/** Chữ gắn sau ngày hạn chưa có lịch nghỉ chính thức; rỗng nếu đã chính thức. */
export const tentativeNote = (d: Date) =>
  d.getFullYear() > HOLIDAYS_OFFICIAL_UNTIL ? ' (dự kiến, chờ lịch nghỉ lễ chính thức)' : '';

const pad = (n: number) => String(n).padStart(2, '0');
const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
const isListed = (d: Date) =>
  HOLIDAYS.has(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);

// Lễ dương lịch: 1/1, 30/4, 1/5, 2/9 (nghỉ hai ngày), 24/11
const SOLAR_HOLIDAYS = [[1, 1], [4, 30], [5, 1], [9, 2], [9, 3], [11, 24]];
const solarByYear = new Map<number, Set<number>>();

/** Ngày nghỉ lễ dương lịch của năm chưa có lịch chính thức; lễ trùng cuối tuần nghỉ bù ngày làm việc kế tiếp */
function solarHolidays(year: number): Set<number> {
  let days = solarByYear.get(year);
  if (!days) {
    const dates = SOLAR_HOLIDAYS.map(([m, d]) => new Date(year, m - 1, d));
    days = new Set(dates.map((d) => d.getTime()));
    for (const holiday of dates.filter(isWeekend)) {
      const off = new Date(holiday);
      while (isWeekend(off) || days.has(off.getTime())) off.setDate(off.getDate() + 1);
      days.add(off.getTime());
    }
    solarByYear.set(year, days);
  }
  return days;
}

const isHoliday = (d: Date) =>
  d.getFullYear() > HOLIDAYS_OFFICIAL_UNTIL ? solarHolidays(d.getFullYear()).has(d.getTime()) : isListed(d);

/** Ngày hạn thực tế: thứ Bảy, Chủ nhật, ngày nghỉ lễ → ngày làm việc liền kề sau. */
export function toWorkingDay(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  while (isWeekend(d) || isHoliday(d)) d.setDate(d.getDate() + 1);
  return d;
}

/** Số ngày lịch từ `from` đến `to` theo ngày local, bỏ giờ (âm nếu `to` trước `from`). */
export function daysBetween(from: Date, to: Date): number {
  const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return (utc(to) - utc(from)) / 86_400_000;
}

/** Số ngày tính tiền chậm nộp khi hạn là `due` (chưa dời ngày nghỉ) và nộp tiền ngày `paid`. */
export function daysLate(due: Date, paid: Date): number {
  return Math.max(0, daysBetween(toWorkingDay(due), paid) - 1);
}

/** Hạn khai tháng `month` (1–12) năm `year`: ngày 20 tháng sau. */
export const monthlyDeadline = (year: number, month: number) =>
  toWorkingDay(new Date(year, month, 20));

/** Hạn khai quý `quarter` năm `year`: ngày cuối cùng của tháng đầu quý sau. */
export const quarterDeadline = (year: number, quarter: 1 | 2 | 3 | 4) =>
  toWorkingDay(new Date(year, quarter * 3 + 1, 0));

/** Hạn quyết toán năm `year`: tổ chức cuối tháng 3, cá nhân tự quyết toán TNCN cuối tháng 4 năm sau. */
export const annualDeadline = (year: number, who: 'org' | 'individual') =>
  toWorkingDay(new Date(year + 1, who === 'org' ? 3 : 4, 0));
