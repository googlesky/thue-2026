// Golden: "do I have to settle my PIT myself?" (Decree 253/2026 Article 51).
// Library cases use explicit dates; SSR checks compute every date from the running clock.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { SettlementCheck } from '@/components/SettlementCheck';
import {
  DEFAULT_ANSWERS, OUTCOMES, REASONS, checkSettlement, settlementPeriod, settlementView,
  type SettlementAnswers,
} from '@/lib/settlementCheck';
import { annualDeadline, daysBetween } from '@/lib/taxDeadlines';
import { formatDate } from '@/lib/taxCalculator';

const a = (patch: Partial<SettlementAnswers> = {}): SettlementAnswers => ({ ...DEFAULT_ANSWERS, ...patch });

// --- hand-checked cases ---
const cases: [Partial<SettlementAnswers>, string, string][] = [
  [{}, 'authorize', 'one-source'],
  [{ casual: 'small' }, 'authorize', 'one-source-plus-casual'],
  [{ balance: 'skip' }, 'none', 'overpaid-no-refund'], // 51.1.a comes before the authorisation of 51.2
  [{ casual: 'small', balance: 'refund' }, 'optional', 'casual-refund'],
  [{ casual: 'small', balance: 'skip' }, 'none', 'overpaid-no-refund'],
  [{ casual: 'other', balance: 'owe' }, 'self', 'casual-over-limit'],
  [{ stillThere: false, balance: 'refund' }, 'self', 'left-employer'],
  [{ contracts: 'many' }, 'self', 'many-sources'],
  [{ contracts: 'many', balance: 'skip' }, 'none', 'overpaid-no-refund'],
  [{ extras: true }, 'self', 'extras'],
  [{ stillThere: false, casual: 'small', extras: true, balance: 'skip' }, 'self', 'extras'],
  [{ contracts: 'none', casual: 'small' }, 'optional', 'casual-only'],
  [{ contracts: 'none', casual: 'small', balance: 'skip' }, 'none', 'overpaid-no-refund'],
  [{ contracts: 'none', casual: 'other', balance: 'owe' }, 'self', 'no-contract'],
  [{ contracts: 'none', extras: true, balance: 'owe' }, 'none', 'no-income'],
];
cases.forEach(([patch, outcome, reason], i) => {
  assert.deepEqual(checkSettlement(a(patch)), { outcome, reason }, `case ${i + 1}`);
});

// --- whole grid: 3 x 2 x 3 x 2 x 4 ---
const counts: Record<string, number> = { authorize: 0, self: 0, optional: 0, none: 0 };
for (const contracts of ['one', 'many', 'none'] as const)
  for (const stillThere of [true, false])
    for (const casual of ['none', 'small', 'other'] as const)
      for (const extras of [true, false])
        for (const balance of ['unknown', 'owe', 'refund', 'skip'] as const)
          counts[checkSettlement({ contracts, stillThere, casual, extras, balance }).outcome]++;
assert.deepEqual(counts, { authorize: 5, self: 100, optional: 7, none: 32 });

// --- wording ---
assert.equal(OUTCOMES.authorize.title, 'Bạn được ủy quyền cho công ty quyết toán thay');
assert.equal(OUTCOMES.self.title, 'Bạn phải tự quyết toán với cơ quan thuế');
assert.equal(OUTCOMES.optional.title, 'Không bắt buộc, nhưng nên tự quyết toán để được hoàn thuế');
assert.equal(OUTCOMES.none.title, 'Bạn không phải quyết toán');
// The stamp is what gets read first: "optional" must never read as "nothing to do"
assert.equal(OUTCOMES.optional.stamp, 'Nên tự quyết toán');
for (const [reason, { text, basis }] of Object.entries(REASONS)) {
  assert.ok(text.length > 20 && /^Điều 51 khoản \d/.test(basis), `${reason}: text and basis`);
}
assert.equal(Object.keys(REASONS).length, 11);
assert.equal(
  REASONS['casual-only'].text,
  'Bình quân không quá 15 triệu đồng mỗi tháng thì cả năm không quá 180 triệu đồng, thấp hơn mức giảm trừ bản thân 186 triệu đồng. Nếu không còn khoản lương nào khác, thuế cả năm bằng 0 và toàn bộ số 10% đã khấu trừ là nộp thừa. Số này chỉ được hoàn khi bạn nộp hồ sơ quyết toán.',
);

// --- period and deadlines ---
const day = (s: string) => new Date(`${s}T09:00:00`);
for (const [today, period, org, individual] of [
  ['2026-12-29', 2026, '31/03/2027', '04/05/2027'],
  ['2027-02-15', 2026, '31/03/2027', '04/05/2027'],
  ['2027-05-04', 2026, '31/03/2027', '04/05/2027'],
  ['2027-06-30', 2026, '31/03/2027', '04/05/2027'],
  ['2027-07-01', 2027, '31/03/2028', '03/05/2028'],
  ['2028-01-10', 2027, '31/03/2028', '03/05/2028'],
] as const) {
  assert.equal(settlementPeriod(day(today)), period, today);
  assert.equal(formatDate(annualDeadline(period, 'org')), org);
  assert.equal(formatDate(annualDeadline(period, 'individual')), individual);
}

// --- what the verdict shows ---
const view = (patch: Partial<SettlementAnswers>, today: string) => settlementView(a(patch), day(today));
const first = view({}, '2026-12-29');
assert.equal(first.deadline?.label, 'Công ty nộp hồ sơ kỳ 2026 chậm nhất');
assert.equal(first.deadline?.date, '31/03/2027');
assert.equal(first.deadline?.countdown, 'còn 92 ngày');
assert.equal(first.deadline?.overdue, false);
assert.equal(first.deadline?.note, '');
assert.equal(first.calcLink, true);
assert.equal(first.lateLink, false);
assert.match(first.deadline!.todo, /^Việc của bạn: làm thủ tục ủy quyền/);
assert.deepEqual(first.notes, []);
assert.equal(view({}, '2027-02-15').deadline?.countdown, 'còn 44 ngày');
assert.equal(view({}, '2027-04-01').deadline?.countdown, 'đã qua hạn 1 ngày');
assert.equal(view({}, '2027-04-01').deadline?.overdue, true);
assert.equal(view({}, '2027-04-01').deadline?.todo, 'Chưa kịp ủy quyền thì bạn tự quyết toán, hạn 04/05/2027.');
assert.equal(view({}, '2027-04-01').lateLink, false, 'late link only when the person files');
const self = { contracts: 'many' } as const;
assert.equal(view(self, '2027-04-01').deadline?.label, 'Hạn tự quyết toán kỳ 2026');
assert.equal(view(self, '2027-04-01').deadline?.countdown, 'còn 33 ngày');
assert.equal(view(self, '2027-05-04').deadline?.countdown, 'hôm nay là hạn chót');
assert.equal(view(self, '2027-05-04').lateLink, false);
assert.equal(view(self, '2027-05-05').deadline?.countdown, 'đã qua hạn 1 ngày');
assert.equal(view(self, '2027-05-05').lateLink, true);
// Nothing owed, nothing late to pay
assert.equal(view({ ...self, balance: 'refund' }, '2027-05-05').lateLink, false);
assert.equal(view({ contracts: 'none', casual: 'small' }, '2027-05-05').lateLink, false);
assert.equal(view({}, '2027-05-05').deadline?.todo, 'Chưa kịp ủy quyền thì bạn tự quyết toán. Hạn 04/05/2027 cũng đã qua, hãy nộp sớm.');
assert.match(view(self, '2027-07-01').deadline!.note, /dự kiến/);

const none = view({ contracts: 'none' }, '2027-05-05');
assert.equal(none.deadline, null);
assert.equal(none.calcLink, false);
assert.equal(none.lateLink, false);

const has = (patch: Partial<SettlementAnswers>, part: string) =>
  view(patch, '2026-12-29').notes.some((n) => n.includes(part));
assert.ok(has({ casual: 'small' }, 'thì đừng ủy quyền'));
assert.ok(!has({ casual: 'small', balance: 'refund' }, 'thì đừng ủy quyền'), 'the verdict already says it');
assert.ok(has({ balance: 'skip' }, 'vẫn có thể ủy quyền'));
assert.ok(!has({ contracts: 'many', balance: 'skip' }, 'vẫn có thể ủy quyền'));
for (const balance of ['unknown', 'owe', 'refund', 'skip'] as const) {
  assert.equal(has({ contracts: 'many', balance }, 'bạn được bỏ qua việc quyết toán'), balance === 'unknown' || balance === 'refund', `skip note ${balance}`);
  assert.equal(has({ contracts: 'many', balance }, '50.000 đồng trở xuống được miễn'), balance === 'unknown' || balance === 'owe', `50k note ${balance}`);
  assert.equal(has({ extras: true, balance }, 'bạn được bỏ qua việc quyết toán'), false);
}
assert.ok(!has({ contracts: 'none', casual: 'small' }, '50.000 đồng trở xuống được miễn'), 'no tax due, nothing to waive');

assert.equal(
  first.share,
  `Bạn được ủy quyền cho công ty quyết toán thay. ${REASONS['one-source'].text} (Điều 51 khoản 2 điểm a, Nghị định 253/2026/NĐ-CP). Hạn: 31/03/2027. Kiểm tra trường hợp của bạn: https://thue.1devops.io/tinh-thue/ai-phai-quyet-toan-thue/`,
);
assert.ok(!none.share.includes('Hạn:'));

// --- SSR: default answers, running clock ---
const html = renderToString(<SettlementCheck />).replace(/<!-- -->/g, '');
assert.ok(!/\p{Extended_Pictographic}/u.test(html), 'no emoji');
assert.ok(!/NaN|undefined/.test(html));
for (const [tag, , attrs] of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
  if (/type="(radio|checkbox)"/.test(attrs)) continue; // checked below: wrapped in <label>
  const id = attrs.match(/\bid="([^"]+)"/)?.[1];
  assert.ok(id && html.includes(`for="${id}"`), `unlabelled ${tag}`);
}
const radios = (html.match(/type="radio"/g) ?? []).length;
assert.equal(radios, 3 + 2 + 3 + 2 + 4);
assert.equal((html.match(/<label[^>]*><input[^>]*type="radio"/g) ?? []).length, radios, 'every radio inside a label');
assert.equal((html.match(/<fieldset/g) ?? []).length, 5);
assert.equal((html.match(/<legend/g) ?? []).length, 5);
const now = new Date();
const deadline = annualDeadline(settlementPeriod(now), 'org');
const left = daysBetween(now, deadline);
for (const text of [
  'Bạn được ủy quyền cho công ty quyết toán thay',
  REASONS['one-source'].text,
  formatDate(deadline),
  `Trong năm ${settlementPeriod(now)}, bạn nhận lương`,
  left > 0 ? `còn ${left} ngày` : left === 0 ? 'hôm nay là hạn chót' : `đã qua hạn ${-left} ngày`,
  'href="/tinh-thue/quyet-toan-thue-tncn/"',
  'Sao chép kết quả',
]) assert.ok(html.includes(text), `missing "${text}"`);

console.log('settlement-check: OK');
