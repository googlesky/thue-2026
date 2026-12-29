// Who has to file their own PIT finalisation: Decree 253/2026/ND-CP Article 51.
// Every function takes the date as an argument so golden tests can run under any clock.
import { SMALL_SETTLEMENT_AMOUNT } from '@/lib/annualSettlementCalculator';
import { SITE_URL } from '@/lib/site';
import { CASUAL_INCOME_NO_SETTLEMENT_LIMIT, NEW_DEDUCTIONS, formatDate, formatNumber } from '@/lib/taxCalculator';
import { annualDeadline, daysBetween, tentativeNote } from '@/lib/taxDeadlines';
import { toolPath } from '@/lib/toolPages';

export interface SettlementAnswers {
  contracts: 'one' | 'many' | 'none'; // organisations paying salary under a labour contract of 3 months or more
  stillThere: boolean; // only read when contracts === 'one'
  casual: 'none' | 'small' | 'other'; // small = averages <= 15m/month over the year AND already withheld at 10%
  extras: boolean; // wants Article 49 deductions or an Article 40 reduction
  balance: 'unknown' | 'owe' | 'refund' | 'skip'; // skip = overpaid and does not want the refund
}
export type SettlementOutcome = 'authorize' | 'self' | 'optional' | 'none';
export type SettlementReason =
  | 'no-income' | 'extras' | 'one-source' | 'one-source-plus-casual' | 'overpaid-no-refund'
  | 'casual-only' | 'casual-refund' | 'many-sources' | 'no-contract' | 'casual-over-limit' | 'left-employer';

export const DEFAULT_ANSWERS: SettlementAnswers =
  { contracts: 'one', stillThere: true, casual: 'none', extras: false, balance: 'unknown' };

// 51.2.a, 51.2.b
const canAuthorize = (a: SettlementAnswers) => a.contracts === 'one' && a.stillThere && a.casual !== 'other';

// Order matters: each line is one clause of Decree 253/2026 Article 51
export function checkSettlement(a: SettlementAnswers): { outcome: SettlementOutcome; reason: SettlementReason } {
  if (a.contracts === 'none' && a.casual === 'none') return { outcome: 'none', reason: 'no-income' };
  if (a.extras) return { outcome: 'self', reason: 'extras' }; // 51.3
  if (a.balance === 'skip') return { outcome: 'none', reason: 'overpaid-no-refund' }; // 51.1.a
  if (canAuthorize(a)) {
    // The employer only settles the main salary: the 10% withheld elsewhere comes back only by filing in person (51.1, last paragraph)
    if (a.casual === 'small' && a.balance === 'refund') return { outcome: 'optional', reason: 'casual-refund' };
    return { outcome: 'authorize', reason: a.casual === 'small' ? 'one-source-plus-casual' : 'one-source' };
  }
  if (a.contracts === 'none' && a.casual === 'small') return { outcome: 'optional', reason: 'casual-only' };
  return {
    outcome: 'self',
    reason: a.contracts === 'many' ? 'many-sources' : a.contracts === 'none' ? 'no-contract'
      : a.stillThere ? 'casual-over-limit' : 'left-employer',
  };
}

// The period people are settling: from 1 July the finished year is behind them and the running year
// is the one to plan for. A product choice, not a legal date.
export const settlementPeriod = (today: Date) => (today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1);

const million = (value: number) => `${formatNumber(value / 1_000_000)} triệu đồng`;
const CASUAL = million(CASUAL_INCOME_NO_SETTLEMENT_LIMIT);

export const OUTCOMES: Record<SettlementOutcome, { stamp: string; title: string }> = {
  authorize: { stamp: 'Được ủy quyền', title: 'Bạn được ủy quyền cho công ty quyết toán thay' },
  self: { stamp: 'Tự quyết toán', title: 'Bạn phải tự quyết toán với cơ quan thuế' },
  optional: { stamp: 'Nên tự quyết toán', title: 'Không bắt buộc, nhưng nên tự quyết toán để được hoàn thuế' },
  none: { stamp: 'Không phải làm', title: 'Bạn không phải quyết toán' },
};

export const REASONS: Record<SettlementReason, { text: string; basis: string }> = {
  'one-source': {
    text: 'Cả năm bạn chỉ có một nơi trả lương theo hợp đồng lao động từ 3 tháng trở lên và vẫn đang làm ở đó lúc quyết toán. Làm không đủ 12 tháng trong năm vẫn được ủy quyền.',
    basis: 'Điều 51 khoản 2 điểm a',
  },
  'one-source-plus-casual': {
    text: `Bạn có một nơi trả lương chính và khoản vãng lai bình quân không quá ${CASUAL} mỗi tháng đã bị khấu trừ 10%. Phần lương chính được ủy quyền; khoản vãng lai không phải quyết toán.`,
    basis: 'Điều 51 khoản 2 điểm b, khoản 1 điểm b',
  },
  extras: {
    text: 'Tiền khám chữa bệnh, học phí, từ thiện và việc giảm thuế do thiên tai, dịch bệnh, hỏa hoạn, tai nạn, bệnh hiểm nghèo chỉ được tính khi bạn tự quyết toán, kể cả khi bạn đủ điều kiện ủy quyền.',
    basis: 'Điều 51 khoản 3, Điều 49, Điều 40',
  },
  'many-sources': {
    text: 'Bạn có từ hai nơi trả lương theo hợp đồng lao động từ 3 tháng trở lên nên không thuộc trường hợp được ủy quyền.',
    basis: 'Điều 51 khoản 2',
  },
  'left-employer': {
    text: 'Bạn không còn làm ở nơi trả lương vào lúc quyết toán nên nơi đó không quyết toán thay được.',
    basis: 'Điều 51 khoản 2 điểm a',
  },
  'casual-over-limit': {
    text: `Khoản vãng lai của bạn vượt bình quân ${CASUAL} mỗi tháng hoặc chưa bị khấu trừ 10%, nên phải gộp với lương chính để quyết toán.`,
    basis: 'Điều 51 khoản 1 điểm b, khoản 2 điểm b',
  },
  'no-contract': {
    text: 'Bạn không có nơi nào ký hợp đồng lao động từ 3 tháng trở lên để ủy quyền.',
    basis: 'Điều 51 khoản 2',
  },
  'casual-only': {
    text: `Bình quân không quá ${CASUAL} mỗi tháng thì cả năm không quá ${million(CASUAL_INCOME_NO_SETTLEMENT_LIMIT * 12)}, thấp hơn mức giảm trừ bản thân ${million(NEW_DEDUCTIONS.personal * 12)}. Nếu không còn khoản lương nào khác, thuế cả năm bằng 0 và toàn bộ số 10% đã khấu trừ là nộp thừa. Số này chỉ được hoàn khi bạn nộp hồ sơ quyết toán.`,
    basis: 'Điều 51 khoản 1 điểm a',
  },
  'casual-refund': {
    text: 'Phần lương chính được ủy quyền, nhưng công ty không quyết toán khoản vãng lai. Muốn được hoàn cả số 10% đã khấu trừ ở khoản đó thì bạn tự quyết toán: cơ quan thuế gộp mọi nguồn lương trong năm và trừ toàn bộ số đã khấu trừ.',
    basis: 'Điều 51 khoản 1, khoản 2 điểm b',
  },
  'overpaid-no-refund': {
    text: 'Số thuế phải nộp cả năm nhỏ hơn số đã bị khấu trừ và bạn không đề nghị hoàn hay bù trừ sang kỳ sau thì không phải quyết toán. Không nộp hồ sơ thì số nộp thừa không được hoàn.',
    basis: 'Điều 51 khoản 1 điểm a',
  },
  'no-income': {
    text: 'Bạn không có thu nhập từ tiền lương, tiền công trong năm.',
    basis: 'Điều 51 khoản 1',
  },
};

/** Everything the verdict prints for one set of answers on one day. */
export function settlementView(answers: SettlementAnswers, today: Date) {
  const { outcome, reason } = checkSettlement(answers);
  const period = settlementPeriod(today);
  const { balance } = answers;
  const files = outcome === 'self' || outcome === 'optional';

  let deadline = null;
  if (outcome !== 'none') {
    const own = annualDeadline(period, 'individual');
    const due = files ? own : annualDeadline(period, 'org');
    const left = daysBetween(today, due);
    deadline = {
      label: files ? `Hạn tự quyết toán kỳ ${period}` : `Công ty nộp hồ sơ kỳ ${period} chậm nhất`,
      date: formatDate(due),
      note: tentativeNote(due).trim(),
      countdown: left > 0 ? `còn ${left} ngày` : left === 0 ? 'hôm nay là hạn chót' : `đã qua hạn ${-left} ngày`,
      overdue: left < 0,
      todo: files ? '' : left < 0
        ? `Chưa kịp ủy quyền thì bạn tự quyết toán${daysBetween(today, own) < 0 ? `. Hạn ${formatDate(own)} cũng đã qua, hãy nộp sớm.` : `, hạn ${formatDate(own)}.`}`
        : 'Việc của bạn: làm thủ tục ủy quyền theo hướng dẫn của công ty, trước ngày này.',
    };
  }

  const notes: string[] = [];
  if (reason === 'one-source-plus-casual')
    notes.push('Muốn lấy lại một phần số 10% đã khấu trừ thì đừng ủy quyền: khi tự quyết toán, cơ quan thuế gộp mọi nguồn lương và trừ số đã khấu trừ. Có lợi hay không tùy mức thu nhập, hãy tính thử trước.');
  if (reason === 'overpaid-no-refund' && canAuthorize(answers))
    notes.push('Bạn vẫn có thể ủy quyền cho công ty quyết toán thay để được hoàn hoặc bù trừ phần lương chính (Điều 51 khoản 2).');
  if (outcome === 'self' && reason !== 'extras' && (balance === 'unknown' || balance === 'refund'))
    notes.push('Nếu tính ra số đã khấu trừ nhiều hơn số phải nộp và bạn không cần hoàn, bạn được bỏ qua việc quyết toán (Điều 51 khoản 1 điểm a).');
  if (outcome === 'self' && (balance === 'owe' || balance === 'unknown'))
    notes.push(`Số phải nộp thêm sau quyết toán từ ${formatNumber(SMALL_SETTLEMENT_AMOUNT)} đồng trở xuống được miễn, nhưng vẫn phải nộp hồ sơ (Nghị định 252/2026/NĐ-CP, Điều 32 khoản 2 điểm a).`);

  const { title } = OUTCOMES[outcome];
  const { text, basis } = REASONS[reason];
  const share = [
    `${title}. ${text} (${basis}, Nghị định 253/2026/NĐ-CP).`,
    deadline && `Hạn: ${deadline.date}${deadline.note && ` ${deadline.note}`}.`,
    `Kiểm tra trường hợp của bạn: ${SITE_URL}${toolPath('settlement-check')}`,
  ].filter(Boolean).join(' ');

  return {
    outcome,
    reason,
    period,
    deadline,
    notes,
    share,
    calcLink: outcome !== 'none',
    lateLink: outcome === 'self' && balance !== 'refund' && !!deadline?.overdue,
  };
}
