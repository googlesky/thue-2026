import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HeroCompare from '@/components/HeroCompare';
import LawStatus, { LawPending } from '@/components/LawStatus';
import { TAB_GROUPS } from '@/lib/tabCatalog';
import { LAW_CHANGES, formatViDate, type LawChangeGroup } from '@/lib/lawChanges';

/**
 * Trang chủ - "Luật đổi. Lương bạn đổi bao nhiêu?"
 *
 * Việc duy nhất của trang: cho người lao động thấy ngay luật nào vừa/sắp đổi
 * và thực nhận của họ thay đổi thế nào - trước khi mời dùng công cụ chi tiết.
 */

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Vì sao thực nhận của tôi tăng từ 2026?',
    a: 'Luật 109/2025/QH15 nâng giảm trừ bản thân từ 11 lên 15,5 triệu/tháng và giãn biểu thuế còn 5 bậc. Phần lớn người làm công ăn lương nộp thuế ít hơn, nên thực nhận tăng.',
  },
  {
    q: 'Vì sao từ 01/07/2026 lương tôi lại giảm nhẹ?',
    a: 'Lương cơ sở tăng lên 2,53 triệu kéo trần đóng BHXH, BHYT từ 46,8 lên 50,6 triệu. Nếu lương bạn trên 46,8 triệu/tháng, phần đóng bảo hiểm tăng nên thực nhận giảm một chút; đổi lại mức hưởng BHXH sau này tính trên nền cao hơn.',
  },
  {
    q: 'Từ 01/01/2027 thuế lương có đổi không?',
    a: 'Biểu thuế 5 bậc và mức giảm trừ không đổi. Chỉ trần đóng BHTN đổi theo lương tối thiểu vùng mới (vùng I: từ 106,2 lên 114 triệu), nên ở vùng I chỉ người lương trên 106,2 triệu/tháng mới thấy thực nhận khác.',
  },
  {
    q: 'Tiền học phí, viện phí có được trừ khi tính thuế không?',
    a: 'Có, từ kỳ tính thuế 2026. Chi khám chữa bệnh trong danh mục BHYT được trừ tối đa 23 triệu/năm, học phí tối đa 24 triệu/năm, cho bản thân và người phụ thuộc, cần hóa đơn chứng từ và không được chi trả từ nguồn khác. Muốn được trừ, bạn phải tự quyết toán thuế (không ủy quyền cho công ty).',
  },
  {
    q: 'Số liệu ở đây lấy từ đâu?',
    a: 'Công thức bám theo văn bản pháp luật: Luật 109/2025/QH15 (sửa đổi bởi Luật 09/2026/QH16), Nghị định 253/2026/NĐ-CP, Thông tư 87/2026/TT-BTC, Nghị quyết 110/2025/UBTVQH15, Nghị định 141/2026/NĐ-CP, Nghị định 161/2026/NĐ-CP, Nghị định 293/2025/NĐ-CP. Phần từ 2027 theo Luật 33/2026/QH16, Luật 66/2025/QH15, Nghị quyết 43/2026/QH16, Nghị định 398/2026, 399/2026, 417/2026 và 424/2026/NĐ-CP. Thuế xăng dầu theo Nghị quyết 579/2018/UBTVQH14 và Nghị quyết 45/2026/NQ-CP; mức từ 01/01/2027 còn chờ nghị quyết của Chính phủ. Mỗi mốc hiệu lực được tính đúng theo ngày.',
  },
  {
    q: 'Tôi cần khai gì để dùng công cụ?',
    a: 'Không cần đăng ký hay nhập thông tin cá nhân. Mọi phép tính chạy ngay trên trình duyệt của bạn.',
  },
];

const NEXT_CHANGE = LAW_CHANGES.find((g) => g.effective === '2027-01-01');
const LATER_CHANGES = LAW_CHANGES.filter((g) => g.effective > '2027-01-01');
const CHANGES_2026 = LAW_CHANGES.filter((g) => g.effective < '2027-01-01');

function LawCard({ group }: { group: LawChangeGroup }) {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex items-center justify-between gap-3 flex-wrap px-5 sm:px-6 py-4 border-b border-line bg-primary-50/50">
        <span className="stamp">Từ {formatViDate(group.effective)}</span>
        <span className="text-xs text-primary-400 flex items-center gap-x-2 gap-y-1 flex-wrap">
          <LawStatus group={{ effective: group.effective, until: group.until }} />
          <span>{group.note}</span>
        </span>
      </div>
      <ul className="divide-y divide-line">
        {group.items.map((item) => (
          <li key={item.label} className="px-5 sm:px-6 py-4">
            <div className="flex items-baseline justify-between gap-x-3 gap-y-1 flex-wrap">
              <p className="font-semibold text-primary-700 text-sm">
                {item.tab ? (
                  <Link
                    href={`/tinh-thue#${item.tab}`}
                    className="hover:underline underline-offset-4 decoration-primary-200"
                  >
                    {item.label}
                  </Link>
                ) : (
                  item.label
                )}
                <LawPending item={item} />
              </p>
              <p className="font-data text-[13px] text-primary-600">
                <span className="text-primary-400 line-through decoration-seal/40">
                  {item.before}
                </span>{' '}
                <span aria-hidden>→</span>{' '}
                <span className="font-semibold">{item.after}</span>
              </p>
            </div>
            <p className="text-xs text-primary-400 mt-1.5">
              Ảnh hưởng: {item.affects}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-paper">
      <Header variant="solid" showSpacer={true} />

      {/* ===== Hero: luận đề + phiếu so sánh ===== */}
      <section className="border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
            <div className="max-w-xl">
              <p className="font-data text-xs font-semibold tracking-[0.08em] text-seal uppercase mb-5">
                Luật 109/2025/QH15 · NĐ 253/2026/NĐ-CP
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-primary-700 leading-[1.08] mb-6">
                Luật đổi.
                <br />
                Lương bạn đổi bao nhiêu?
              </h1>
              <p className="text-lg text-primary-500 leading-relaxed mb-8">
                Năm 2026 đã đổi hai đợt: thuế lương giảm từ 01/01, trần bảo hiểm
                tăng từ 01/07. Đợt 01/01/2027 chạm vào lương tối thiểu, thuế
                GTGT, xăng, bia rượu và hộ kinh doanh. Nhập lương để xem thực
                nhận của bạn qua từng mốc.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/tinh-thue"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg transition-colors"
                >
                  Tính chi tiết trường hợp của bạn
                </Link>
                <a
                  href="#thay-doi"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-primary-600 font-semibold rounded-lg border border-line hover:border-primary-300 bg-white transition-colors"
                >
                  Xem điều gì thay đổi
                </a>
                <Link
                  href="/tinh-thue#tax-changes"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-primary-600 font-semibold rounded-lg border border-line hover:border-primary-300 bg-white transition-colors"
                >
                  So sánh nay và 2027
                </Link>
              </div>

              {/* Ba con số cốt lõi của đợt đổi luật */}
              <ul className="mt-10 pt-6 border-t border-line space-y-3 max-w-md">
                {[
                  { label: 'Giảm trừ bản thân', value: '11tr → 15,5tr đ/tháng' },
                  { label: 'Lương tối thiểu vùng I (01/01/2027)', value: '5,31tr → 5,7tr đ' },
                  { label: 'Trần BHXH · BHYT (từ 01/07)', value: '46,8tr → 50,6tr đ' },
                ].map((row) => (
                  <li key={row.label} className="leader-row">
                    <span className="leader-label text-sm text-primary-500">{row.label}</span>
                    <span className="leader-dots" aria-hidden />
                    <span className="font-data text-sm font-semibold text-primary-700 whitespace-nowrap">
                      {row.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <HeroCompare />
          </div>
        </div>
      </section>

      {/* ===== Sổ thay đổi luật ===== */}
      <section id="thay-doi" className="border-b border-line scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow mb-3">Sổ thay đổi</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-primary-700 mb-3">
              Thuế, bảo hiểm đổi gì từ 2027?
            </h2>
            <p className="text-primary-500">
              Từng khoản mục, trước và sau, kèm nhóm người bị ảnh hưởng. Bấm vào
              tên khoản mục để tính thử.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {NEXT_CHANGE && <LawCard group={NEXT_CHANGE} />}
            <div className="grid grid-cols-1 gap-6">
              {LATER_CHANGES.map((group) => (
                <LawCard key={group.effective} group={group} />
              ))}
            </div>
          </div>

          <details className="mt-12">
            <summary className="cursor-pointer py-2.5 text-xl font-bold text-primary-700">
              Đã đổi trong 2026{' '}
              <span className="text-sm font-normal text-primary-400">
                ({CHANGES_2026.reduce((n, g) => n + g.items.length, 0)} khoản mục)
              </span>
            </summary>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start mt-5">
              {CHANGES_2026.map((group) => (
                <LawCard key={group.effective} group={group} />
              ))}
            </div>
          </details>
        </div>
      </section>

      {/* ===== Danh mục công cụ ===== */}
      <section id="cong-cu" className="border-b border-line scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow mb-3">Bộ công cụ</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-primary-700 mb-3">
              Tính cho đúng trường hợp của bạn
            </h2>
            <p className="text-primary-500">
              {TAB_GROUPS.reduce((n, g) => n + g.tabs.length, 0)} công cụ dùng
              chung một nguồn công thức, chia theo việc bạn cần làm.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-10 lg:gap-x-8 gap-y-10">
            {TAB_GROUPS.map((group) => (
              <div key={group.id}>
                <p className="eyebrow pb-3 border-b border-line mb-1">
                  {group.label}
                  <span className="font-data text-primary-300 ml-2">
                    {String(group.tabs.length).padStart(2, '0')}
                  </span>
                </p>
                <ul>
                  {group.tabs.map((tab) => (
                    <li key={tab.id}>
                      <Link
                        href={`/tinh-thue#${tab.id}`}
                        className="group flex items-baseline justify-between gap-3 lg:flex-col lg:items-start lg:gap-0.5 py-2.5 border-b border-line/60 hover:border-primary-300 transition-colors"
                      >
                        <span className="text-sm font-medium text-primary-600 group-hover:text-primary-700">
                          {tab.label}
                        </span>
                        <span className="text-xs text-primary-300 text-right lg:text-left hidden sm:block">
                          {tab.description}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Hỏi nhanh + nguồn ===== */}
      <section className="border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div>
              <p className="eyebrow mb-3">Hỏi nhanh</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-primary-700">
                Người lao động hay hỏi
              </h2>
            </div>
            <div className="lg:col-span-2">
              <ul className="divide-y divide-line">
                {FAQ.map((item) => (
                  <li key={item.q} className="py-5 first:pt-0">
                    <p className="font-semibold text-primary-700 mb-1.5">{item.q}</p>
                    <p className="text-sm text-primary-500 leading-relaxed">{item.a}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-xs text-primary-400 leading-relaxed">
                Căn cứ:{' '}
                <span className="font-data">Luật 109/2025/QH15</span> ·{' '}
                <span className="font-data">Luật 09/2026/QH16</span> ·{' '}
                <span className="font-data">NĐ 253/2026/NĐ-CP</span> ·{' '}
                <span className="font-data">TT 87/2026/TT-BTC</span> ·{' '}
                <span className="font-data">NQ 110/2025/UBTVQH15</span> ·{' '}
                <span className="font-data">NĐ 141/2026/NĐ-CP</span> ·{' '}
                <span className="font-data">NĐ 161/2026/NĐ-CP</span> ·{' '}
                <span className="font-data">NĐ 293/2025/NĐ-CP</span> ·{' '}
                <span className="font-data">Luật 33/2026/QH16</span> ·{' '}
                <span className="font-data">NQ 43/2026/QH16</span> ·{' '}
                <span className="font-data">Luật 66/2025/QH15</span> ·{' '}
                <span className="font-data">NĐ 398/2026/NĐ-CP</span> ·{' '}
                <span className="font-data">NĐ 399/2026/NĐ-CP</span> ·{' '}
                <span className="font-data">NĐ 417/2026/NĐ-CP</span> ·{' '}
                <span className="font-data">NĐ 424/2026/NĐ-CP</span>. Công cụ
                mang tính tham khảo, không thay thế tư vấn thuế chính thức.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
