'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  DEFAULT_ANSWERS, OUTCOMES, REASONS, settlementPeriod, settlementView,
  type SettlementAnswers,
} from '@/lib/settlementCheck';
import { copyToClipboard } from '@/lib/snapshotCodec';
import { toolHref } from '@/lib/toolPages';
import { TaxCard } from './OtherTaxes/fields';

const linkClass = 'inline-flex min-h-[44px] items-center text-sm font-semibold text-primary-700 underline decoration-line decoration-2 underline-offset-4 hover:decoration-primary-600';

/** One question of the slip: a fieldset whose whole rows are tappable radios */
function Choice<T extends string | boolean>({ number, legend, hint, options, value, onChange, inline }: {
  number: number;
  legend: string;
  hint?: ReactNode;
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
  inline?: boolean; // two short answers side by side
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 flex gap-2 text-base font-semibold text-primary-700">
        <span className="font-data text-primary-400">{number}.</span>
        <span>{legend}</span>
      </legend>
      {hint && <p className="mb-2 text-xs text-primary-500">{hint}</p>}
      <div className={inline ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
        {options.map(([option, label]) => (
          <label
            key={String(option)}
            className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-base transition-colors ${
              option === value
                ? 'border-primary-700 bg-primary-50 font-medium text-primary-700 shadow-[inset_0_0_0_1px_#182230]'
                : 'border-line bg-white text-primary-600 hover:border-primary-300'
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
              className="h-5 w-5 shrink-0 accent-primary-700"
            />
            <span className="min-w-0">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettlementCheck() {
  const [today] = useState(() => new Date());
  const [answers, setAnswers] = useState<SettlementAnswers>(DEFAULT_ANSWERS);
  const [copied, setCopied] = useState(false);
  const [canCopy, setCanCopy] = useState(true);
  const [showBar, setShowBar] = useState(false);
  const questions = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const slip = useRef<HTMLDivElement>(null);

  const period = settlementPeriod(today);
  const view = settlementView(answers, today);
  const { stamp, title } = OUTCOMES[view.outcome];
  const { text, basis } = REASONS[view.reason];
  const { deadline } = view;
  const set = <K extends keyof SettlementAnswers>(key: K) => (value: SettlementAnswers[K]) =>
    setAnswers((current) => ({ ...current, [key]: value }));
  let n = 0;

  // Answering can happen with the verdict off screen (below on a phone, above on a short desktop window):
  // while the questions are in view and the verdict headline is not, a bottom bar carries it
  useEffect(() => {
    if (!questions.current || !heading.current || typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => seen.set(entry.target, entry.isIntersecting));
      setShowBar(!!seen.get(questions.current!) && !seen.get(heading.current!));
    }, { rootMargin: '-72px 0px 0px 0px' }); // a headline under the site header is not on screen
    observer.observe(questions.current);
    observer.observe(heading.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (await copyToClipboard(view.share)) setCopied(true);
    else setCanCopy(false);
  };

  return (
    <>
      <TaxCard
        title="Bạn có phải tự quyết toán thuế?"
        intro={`Kỳ quyết toán ${period}. Áp dụng cho cá nhân cư trú.`}
        sources={[
          'Nghị định 253/2026/NĐ-CP: Điều 51 (quyết toán, ủy quyền), Điều 50 khoản 2 (khấu trừ 10%), Điều 49 (giảm trừ từ thiện, y tế, giáo dục), Điều 40 (giảm thuế)',
          'Nghị định 252/2026/NĐ-CP: Điều 10 khoản 5 (hạn nộp hồ sơ), Điều 32 khoản 2 (miễn số nộp thêm đến 50.000 đồng)',
        ]}
        form={
          <div ref={questions} className="space-y-6">
            <Choice
              number={++n}
              legend={`Trong năm ${period}, bạn nhận lương theo hợp đồng lao động từ 3 tháng trở lên ở mấy nơi?`}
              hint="Được điều chuyển do công ty cũ sáp nhập, hợp nhất, chia, tách, đổi loại hình, hoặc chuyển trong cùng một hệ thống thì vẫn tính là một nơi."
              options={[
                ['one', 'Một nơi'],
                ['many', 'Từ hai nơi trở lên (đổi việc hoặc làm song song)'],
                ['none', 'Không nơi nào (chỉ làm tự do, thời vụ, cộng tác)'],
              ]}
              value={answers.contracts}
              onChange={set('contracts')}
            />
            {answers.contracts === 'one' && (
              <Choice
                number={++n}
                legend={`Đến lúc quyết toán, đầu năm ${period + 1}, bạn còn làm ở nơi đó không?`}
                options={[[true, 'Còn làm'], [false, 'Đã nghỉ']]}
                value={answers.stillThere}
                onChange={set('stillThere')}
                inline
              />
            )}
            <Choice
              number={++n}
              legend="Bạn có thu nhập vãng lai không?"
              hint="Đó là khoản nhận khi không ký hợp đồng lao động hoặc hợp đồng dưới 3 tháng."
              options={[
                ['none', 'Không có'],
                ['small', 'Có, bình quân cả năm không quá 15 triệu đồng mỗi tháng và đã bị khấu trừ 10%'],
                ['other', 'Có, bình quân trên 15 triệu đồng mỗi tháng, hoặc có khoản chưa bị khấu trừ 10%'],
              ]}
              value={answers.casual}
              onChange={set('casual')}
            />
            <Choice
              number={++n}
              legend="Bạn có muốn kê các khoản sau để giảm thuế không?"
              hint="Tiền khám chữa bệnh, học phí, đóng góp từ thiện; hoặc xin giảm thuế vì thiên tai, dịch bệnh, hỏa hoạn, tai nạn, bệnh hiểm nghèo."
              options={[[false, 'Không'], [true, 'Có']]}
              value={answers.extras}
              onChange={set('extras')}
              inline
            />
            <Choice
              number={++n}
              legend="So với số thuế đã bị khấu trừ trong năm, bạn ước tính mình:"
              options={[
                ['unknown', 'Chưa biết'],
                ['owe', 'Còn phải nộp thêm'],
                ['refund', 'Nộp thừa và muốn được hoàn'],
                ['skip', 'Nộp thừa nhưng không cần hoàn'],
              ]}
              value={answers.balance}
              onChange={set('balance')}
            />
          </div>
        }
        result={
          <div className="space-y-4 lg:sticky lg:top-24">
            {/* The slip: everything a colleague needs fits in one screenshot */}
            <div ref={slip} className="scroll-mt-24 overflow-hidden rounded-[10px] border-2 border-primary-700 bg-white">
              <div className="p-4 sm:p-5">
                <p className="eyebrow">Kết quả · Kỳ quyết toán {period}</p>
                <div key={view.outcome} className="animate-scale-in py-4 text-center">
                  <span className="inline-block max-w-full -rotate-3 rounded-md border-[3px] border-double border-primary-700 px-3 py-2 font-data text-lg font-bold uppercase tracking-[0.06em] text-primary-700 outline outline-1 outline-offset-2 outline-primary-700 sm:px-4 sm:text-2xl sm:tracking-[0.1em]">
                    {stamp}
                  </span>
                </div>
                <h3 ref={heading} className="text-xl font-bold leading-snug text-primary-700 sm:text-2xl">{title}</h3>
                <p className="mt-2 max-w-[60ch] text-sm text-primary-600">{text}</p>
                <p className="mt-2 text-xs text-primary-400">Căn cứ: {basis}, Nghị định 253/2026/NĐ-CP.</p>
              </div>
              {deadline && (
                <div className="border-t-2 border-dashed border-primary-200 bg-paper p-4 sm:px-5">
                  <p className="text-sm font-semibold text-primary-600">{deadline.label}</p>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="font-data text-3xl font-semibold text-primary-700">{deadline.date}</p>
                    <p className={`font-data text-sm font-semibold ${deadline.overdue ? 'text-seal' : 'text-primary-600'}`}>
                      {deadline.countdown}
                    </p>
                  </div>
                  {deadline.note && <p className="text-xs text-primary-500">{deadline.note}</p>}
                  {deadline.todo && <p className="mt-2 text-sm text-primary-600">{deadline.todo}</p>}
                </div>
              )}
              <p className="border-t border-line px-4 py-2 text-right font-data text-[11px] text-primary-400 sm:px-5">thue.1devops.io</p>
            </div>

            {view.notes.map((note) => (
              <p key={note} className="max-w-[60ch] border-l-2 border-primary-200 pl-3 text-sm text-primary-600">{note}</p>
            ))}

            <div className="flex flex-col items-start">
              {view.calcLink && <a href={toolHref('annual-settlement')} className={linkClass}>Tính số phải nộp thêm hoặc được hoàn →</a>}
              {view.lateLink && <a href={toolHref('late-payment')} className={linkClass}>Tính tiền chậm nộp →</a>}
            </div>
            {canCopy && (
              <button type="button" onClick={copy} className="btn-primary min-h-[48px] w-full">
                {copied ? 'Đã sao chép' : 'Sao chép kết quả'}
              </button>
            )}
          </div>
        }
      />
      {showBar && answers !== DEFAULT_ANSWERS && (
        // The full verdict is announced by the result column, so this shortcut stays out of the a11y tree
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          onClick={() => slip.current?.scrollIntoView() /* CSS decides smooth or instant, honouring reduced motion */}
          className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex min-h-[56px] items-center justify-between gap-3 border-t-2 border-primary-700 bg-white px-4 py-2 text-left shadow-lg lg:justify-center lg:gap-10"
        >
          <span key={view.outcome} className="min-w-0 animate-scale-in">
            <span className="block font-data text-sm font-bold uppercase tracking-[0.08em] text-primary-700">{stamp}</span>
            {deadline && <span className="block font-data text-xs text-primary-500">Hạn {deadline.date}</span>}
          </span>
          <span className="shrink-0 text-sm font-semibold text-primary-700 underline underline-offset-4">Xem kết quả <span className="lg:hidden">↓</span><span className="hidden lg:inline">↑</span></span>
        </button>
      )}
    </>
  );
}
