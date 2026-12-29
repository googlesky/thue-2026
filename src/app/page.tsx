import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Wallet2027 from '@/components/Wallet2027';
import { LawPending } from '@/components/LawStatus';
import { CompareBars } from '@/components/ui/CompareBars';
import { formatViDate } from '@/lib/lawChanges';
import { LAW_VERIFIED } from '@/lib/site';
import { TAB_GROUPS, type TabItem, type TabType } from '@/lib/tabCatalog';
import { formatNumber } from '@/lib/taxCalculator';
import { toolPath } from '@/lib/toolPages';
import { HIGHLIGHTS_2027, type Highlight } from '@/lib/wallet2027';

/** Home page answers one question: how does 2027 change my wallet? Only the pay slip runs on the client. */

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Từ 01/01/2027 thuế lương có đổi không?',
    a: 'Biểu thuế 5 bậc và mức giảm trừ không đổi. Chỉ trần đóng BHTN đổi theo lương tối thiểu vùng mới (vùng I: từ 106,2 lên 114 triệu), nên ở vùng I chỉ người lương trên 106,2 triệu/tháng mới thấy thực nhận khác.',
  },
  {
    q: 'Vì sao xăng có ba kịch bản?',
    a: `Luật hiện có đưa thuế môi trường xăng về 4.000 đ/lít từ 01/01/2027. Đến ${formatViDate(LAW_VERIFIED)}, Bộ Tài chính đề xuất hai phương án giảm đến hết 31/3/2027, chưa thấy ban hành. Trang tính theo luật, kèm hai dự thảo để bạn so.`,
  },
  {
    q: 'Chi tiêu nào thuộc diện GTGT 8%?',
    a: 'Ví dụ: ăn ngoài hàng, quần áo, giày dép, đồ dùng gia đình. Không tính: viễn thông, ngân hàng, bảo hiểm, nhà đất, hàng chịu thuế tiêu thụ đặc biệt, xăng. Mức 8% áp dụng đến hết 31/12/2026.',
  },
  {
    q: 'Số liệu ở đây lấy từ đâu, tôi có phải khai gì không?',
    a: `Từ các văn bản pháp luật ghi bên dưới, đối chiếu đến ${formatViDate(LAW_VERIFIED)}. Không cần đăng ký hay nhập thông tin cá nhân; mọi phép tính chạy ngay trên trình duyệt của bạn.`,
  },
];

const FAQ_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

const ROLES: { name: string; change: string; links: [TabType, string][] }[] = [
  {
    name: 'Người đi làm',
    change: 'Biểu thuế 5 bậc và giảm trừ 15,5 triệu đồng giữ nguyên trong 2027. Lương trên 106,2 triệu đồng ở vùng I đóng thêm bảo hiểm thất nghiệp.',
    links: [['calculator', 'Tính thuế từ lương'], ['gross-net', 'Đổi GROSS ⇄ NET'], ['annual-settlement', 'Quyết toán thuế'], ['settlement-check', 'Ai phải quyết toán']],
  },
  {
    name: 'Hộ kinh doanh',
    change: 'Từ 01/01/2027 GTGT theo tỷ lệ hết được giảm 20%. Doanh thu đến 10 tỷ đồng được chọn nộp theo tỷ lệ % doanh thu.',
    links: [['household-business', 'Thuế hộ kinh doanh'], ['business-form', 'So sánh hình thức kinh doanh']],
  },
  {
    name: 'Chủ doanh nghiệp nhỏ',
    change: 'Doanh thu đến 10 tỷ đồng tự chọn nộp thuế TNDN theo tỷ lệ % từ kỳ 2027. Bảo hiểm phía công ty đóng từ 21,5% còn 21,3% từ 01/02 đến 31/12/2027.',
    links: [['corporate-tax', 'Thuế TNDN'], ['employer-cost', 'Chi phí nhà tuyển dụng'], ['vat', 'Thuế GTGT'], ['payroll-batch', 'Bảng lương nhiều người']],
  },
  {
    name: 'Sắp mua xe hoặc nhà',
    change: 'Ô tô điện: trước bạ lần đầu 0% đến hết 31/12/2030. Xe bán tải cabin kép đến 2.500 cm³: tiêu thụ đặc biệt từ 15% lên 18% từ 01/01/2027.',
    links: [['registration-fee', 'Lệ phí trước bạ'], ['mua-nha', 'Vay mua nhà'], ['excise-tax', 'Thuế tiêu thụ đặc biệt']],
  },
];

// Fuel carried no VAT to declare in 2026, which is not the same as a 0% rate
const highlightFormat = ({ key, unit }: Highlight) => (value: number) =>
  key === 'fuel-vat' && value === 0 ? 'không thu' : unit === '%' ? `${formatNumber(value)}%` : `${formatNumber(value)} ${unit}`;

const TOOL_COUNT = TAB_GROUPS.reduce((n, g) => n + g.tabs.length, 0);

const SECTION = 'border-b border-line scroll-mt-20';
const WRAP = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
const H2 = 'text-2xl font-extrabold tracking-tight text-primary-700 sm:text-4xl';
const TEXT_LINK = 'inline-flex min-h-[44px] items-center text-sm font-semibold text-primary-700 underline decoration-primary-200 underline-offset-4 hover:decoration-primary-700';

function ToolLink({ tab }: { tab: TabItem }) {
  return (
    <li>
      <Link
        href={toolPath(tab.id)}
        className="flex min-h-[44px] items-center justify-between gap-3 border-b border-line py-2 text-sm font-medium text-primary-600 hover:border-primary-400 hover:text-primary-700"
      >
        {tab.label}
        <span aria-hidden="true" className="text-primary-300">→</span>
      </Link>
    </li>
  );
}

export default function HomePage() {
  return (
    <main id="main-content" className="min-h-screen bg-paper">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_LD) }} />
      <Header variant="solid" showSpacer={true} />

      <div className={SECTION}>
        <div className={`${WRAP} pb-10 pt-4 sm:pt-10 lg:pb-16 lg:pt-12`}>
          <Wallet2027 />
        </div>
      </div>

      <section className={SECTION} aria-labelledby="roles-title">
        <div className={`${WRAP} py-8 lg:py-16`}>
          <h2 id="roles-title" className={H2}>Bạn là ai?</h2>
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((role) => (
              <div key={role.name} data-role="" className="flex min-w-0 flex-col border-t-4 border-primary-700 pt-3">
                <h3 className="text-lg font-bold text-primary-700">{role.name}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-primary-500">{role.change}</p>
                <div className="mt-2 flex flex-wrap gap-x-4">
                  {role.links.map(([tab, label]) => (
                    <Link key={tab} href={toolPath(tab)} className={TEXT_LINK}>
                      {label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="thay-doi" className={SECTION}>
        <div className={`${WRAP} py-8 lg:py-16`}>
          <h2 className={H2}>Sáu thay đổi chạm vào ví</h2>
          <div className="mt-5 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-3">
            {HIGHLIGHTS_2027.slice(0, 6).map((h) => (
              <div key={h.key} data-highlight={h.key} className="min-w-0 bg-white p-2.5 sm:p-5 [&_li>div:first-child]:basis-16">
                <h3 className="mb-2 min-h-10 text-sm font-bold leading-5 text-primary-700 sm:min-h-0">{h.label}</h3>
                <CompareBars
                  caption={`${h.label}: cuối 2026 và 2027`}
                  format={highlightFormat(h)}
                  rows={[
                    { label: 'Cuối 2026', segments: [{ key: 'v', value: h.before }] },
                    { label: '2027', emphasis: true, segments: [{ key: 'v', value: h.after, pending: h.pending }] },
                  ]}
                />
                {h.pending && (
                  <p className="mt-2 text-xs text-primary-500">
                    Mức tháng 1 đến 3/2027 tùy nghị quyết.
                    <LawPending item={{ pending: 'Chờ nghị quyết', until: '2027-03-31' }} />
                  </p>
                )}
              </div>
            ))}
          </div>
          <Link href={toolPath('tax-changes')} className={`mt-3 ${TEXT_LINK}`}>
            Xem đủ các mốc, từng sắc thuế
          </Link>
        </div>
      </section>

      <section id="cong-cu" className={SECTION}>
        <div className={`${WRAP} py-8 lg:py-16`}>
          <h2 className={H2}>Bộ công cụ</h2>
          <p className="mt-1 text-sm text-primary-500">{TOOL_COUNT} công cụ dùng chung một nguồn công thức.</p>
          <div className="mt-5 grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:gap-x-8 lg:grid-cols-4">
            {TAB_GROUPS.map((group) => (
              <div key={group.id} className="min-w-0">
                <h3 className="eyebrow border-b-2 border-primary-700 pb-2">{group.label}</h3>
                <ul>
                  {group.tabs.slice(0, 4).map((tab) => (
                    <ToolLink key={tab.id} tab={tab} />
                  ))}
                </ul>
                {group.tabs.length > 4 && (
                  <details>
                    <summary className="cursor-pointer py-3 text-sm font-semibold text-primary-700">
                      Xem cả {group.tabs.length} công cụ {group.label.toLowerCase()}
                    </summary>
                    <ul>
                      {group.tabs.slice(4).map((tab) => (
                        <ToolLink key={tab.id} tab={tab} />
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={SECTION}>
        <div className={`${WRAP} grid grid-cols-1 gap-6 py-10 lg:grid-cols-3 lg:gap-10 lg:py-16`}>
          <h2 className={H2}>Hỏi nhanh</h2>
          <div className="min-w-0 lg:col-span-2">
            <ul className="divide-y divide-line">
              {FAQ.map((item) => (
                <li key={item.q} data-faq="" className="py-4 first:pt-0">
                  <h3 className="mb-1 font-semibold text-primary-700">{item.q}</h3>
                  <p className="text-sm leading-relaxed text-primary-500">{item.a}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-primary-400">
              Căn cứ:{' '}
              <span className="font-data">
                Luật 109/2025/QH15 · Luật 09/2026/QH16 · NĐ 253/2026/NĐ-CP · TT 87/2026/TT-BTC · NQ 110/2025/UBTVQH15 · NĐ
                141/2026/NĐ-CP · NĐ 161/2026/NĐ-CP · NĐ 293/2025/NĐ-CP · Luật 33/2026/QH16 · NQ 43/2026/QH16 · Luật
                66/2025/QH15 · NĐ 398/2026/NĐ-CP · NĐ 399/2026/NĐ-CP · NĐ 417/2026/NĐ-CP · NĐ 424/2026/NĐ-CP
              </span>
              . Công cụ mang tính tham khảo, không thay thế tư vấn thuế chính thức.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
