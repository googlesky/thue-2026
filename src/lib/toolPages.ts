// URL, <title> and H1 of each tool page. Pure module, shared by server and client code.
// Slugs are permanent: GitHub Pages cannot redirect.
import { TAB_GROUPS, type TabType } from './tabCatalog';

export interface ToolMeta { slug: string; title: string; h1: string }

export const TOOL_META: Record<TabType, ToolMeta> = {
  calculator: { slug: '', title: 'Tính thuế TNCN 2026, 2027 từ lương gộp', h1: 'Tính thuế thu nhập cá nhân từ lương' },
  'gross-net': { slug: 'luong-gross-net', title: 'Đổi lương GROSS sang NET và ngược lại', h1: 'Đổi lương GROSS ⇄ NET' },
  overtime: { slug: 'luong-tang-ca', title: 'Tính lương tăng ca, làm đêm và phần miễn thuế', h1: 'Tính lương tăng ca, làm đêm' },
  'annual-settlement': { slug: 'quyet-toan-thue-tncn', title: 'Quyết toán thuế TNCN: nộp thêm hay được hoàn', h1: 'Quyết toán thuế TNCN cuối năm' },
  'settlement-check': { slug: 'ai-phai-quyet-toan-thue', title: 'Ai phải tự quyết toán thuế TNCN, ai được ủy quyền', h1: 'Bạn có phải tự quyết toán thuế không?' },
  'payroll-batch': { slug: 'bang-luong-nhieu-nguoi', title: 'Tính lương NET, thuế, bảo hiểm cho cả danh sách nhân viên', h1: 'Tính bảng lương cho nhiều người' },
  'bonus-calculator': { slug: 'thue-thuong-tet', title: 'Tính thuế thưởng Tết, lương tháng 13', h1: 'Thuế thưởng Tết, lương tháng 13' },
  'esop-calculator': { slug: 'thue-esop', title: 'Tính thuế khi bán cổ phiếu ESOP, cổ phiếu thưởng', h1: 'Thuế cổ phiếu thưởng ESOP' },
  'foreigner-tax': { slug: 'thue-nguoi-nuoc-ngoai', title: 'Thuế TNCN người nước ngoài tại Việt Nam', h1: 'Thuế TNCN của người nước ngoài' },
  securities: { slug: 'thue-chung-khoan', title: 'Tính thuế bán chứng khoán, cổ tức, trái phiếu', h1: 'Thuế chứng khoán, cổ tức' },
  rental: { slug: 'thue-cho-thue-nha', title: 'Tính thuế cho thuê nhà, mặt bằng', h1: 'Thuế cho thuê nhà' },
  'household-business': { slug: 'thue-ho-kinh-doanh', title: 'Tính thuế hộ kinh doanh 2026, 2027', h1: 'Thuế hộ kinh doanh, cá nhân kinh doanh' },
  'withholding-tax': { slug: 'khau-tru-thue-tai-nguon', title: 'Khấu trừ thuế TNCN tại nguồn: khi nào, bao nhiêu', h1: 'Khấu trừ thuế tại nguồn' },
  'multi-source-income': { slug: 'thu-nhap-nhieu-nguon', title: 'Tính thuế khi có thu nhập từ nhiều nguồn', h1: 'Thuế khi có nhiều nguồn thu nhập' },
  'content-creator': { slug: 'thue-youtube-tiktok', title: 'Thuế YouTube, TikTok, affiliate của nhà sáng tạo', h1: 'Thuế của nhà sáng tạo nội dung' },
  'crypto-tax': { slug: 'thue-tien-ma-hoa', title: 'Tính thuế bán tiền mã hóa, tài sản số', h1: 'Thuế tài sản số, tiền mã hóa' },
  'gold-tax': { slug: 'thue-vang-mieng', title: 'Thuế chuyển nhượng vàng miếng: quy định và ước tính', h1: 'Thuế vàng miếng' },
  'special-income': { slug: 'thue-ten-mien-bien-so-carbon', title: 'Thuế bán tên miền .vn, biển số, tín chỉ carbon', h1: 'Thuế tên miền .vn, biển số đấu giá, tín chỉ carbon' },
  'income-summary': { slug: 'tong-hop-thu-nhap-nam', title: 'Tổng hợp thu nhập và thuế cả năm', h1: 'Tổng hợp thu nhập cả năm' },
  'real-estate': { slug: 'thue-ban-nha-dat', title: 'Tính thuế, phí khi bán nhà đất', h1: 'Thuế chuyển nhượng nhà đất' },
  pension: { slug: 'luong-huu', title: 'Ước tính lương hưu theo số năm đóng BHXH', h1: 'Ước tính lương hưu' },
  severance: { slug: 'tro-cap-thoi-viec', title: 'Thuế và ước tính trợ cấp thôi việc, BHXH một lần', h1: 'Trợ cấp thôi việc, BHXH một lần' },
  'unemployment-benefit': { slug: 'tro-cap-that-nghiep', title: 'Tính trợ cấp thất nghiệp: mức hưởng, số tháng, mức trần', h1: 'Trợ cấp thất nghiệp' },
  'monthly-planner': { slug: 'ke-hoach-luong-12-thang', title: 'Kế hoạch lương và thuế 12 tháng', h1: 'Kế hoạch lương 12 tháng' },
  'mua-nha': { slug: 'vay-mua-nha', title: 'Tính trả góp vay mua nhà và khả năng vay', h1: 'Vay mua nhà: trả góp và khả năng vay' },
  vat: { slug: 'thue-gtgt', title: 'Tính thuế GTGT 8%, 10%: khấu trừ và trực tiếp', h1: 'Thuế giá trị gia tăng (GTGT)' },
  'corporate-tax': { slug: 'thue-tndn', title: 'Tính thuế thu nhập doanh nghiệp 15%, 17%, 20%', h1: 'Thuế thu nhập doanh nghiệp' },
  'excise-tax': { slug: 'thue-tieu-thu-dac-biet', title: 'Thuế tiêu thụ đặc biệt: bia, rượu, thuốc lá, ô tô', h1: 'Thuế tiêu thụ đặc biệt' },
  'registration-fee': { slug: 'le-phi-truoc-ba', title: 'Tính lệ phí trước bạ ô tô, xe máy, nhà đất', h1: 'Lệ phí trước bạ' },
  'land-tax': { slug: 'thue-dat-phi-nong-nghiep', title: 'Tính thuế đất ở, chung cư (đất phi nông nghiệp)', h1: 'Thuế sử dụng đất phi nông nghiệp' },
  'import-tax': { slug: 'thue-nhap-khau', title: 'Tính thuế nhập khẩu, hàng mua qua sàn nước ngoài', h1: 'Thuế nhập khẩu' },
  'environment-tax': { slug: 'thue-bao-ve-moi-truong', title: 'Thuế bảo vệ môi trường xăng dầu, than, túi ni lông', h1: 'Thuế bảo vệ môi trường' },
  'tax-changes': { slug: 'thay-doi-thue-2027', title: 'Thuế, bảo hiểm 2027 thay đổi gì so với 2026', h1: '2026 ⇄ 2027: thuế nào đổi, đổi bao nhiêu' },
  'salary-compare': { slug: 'so-sanh-offer-luong', title: 'So sánh offer lương: thực nhận tháng và cả năm', h1: 'So sánh offer lương' },
  yearly: { slug: 'so-sanh-thue-theo-nam', title: 'So sánh thuế TNCN 2025, 2026, 2027', h1: 'So sánh thuế theo năm' },
  freelancer: { slug: 'freelancer-hay-nhan-vien', title: 'Freelancer hay nhân viên: ai thực nhận nhiều hơn', h1: 'Freelancer hay nhân viên chính thức' },
  'business-form': { slug: 'so-sanh-hinh-thuc-kinh-doanh', title: 'Làm công, freelancer hay hộ kinh doanh: so sánh thuế', h1: 'So sánh hình thức kinh doanh' },
  'employer-cost': { slug: 'chi-phi-tuyen-dung', title: 'Chi phí công ty trả cho một nhân viên', h1: 'Chi phí nhà tuyển dụng' },
  'couple-optimizer': { slug: 'giam-tru-vo-chong', title: 'Vợ chồng: ai đăng ký người phụ thuộc thì lợi hơn', h1: 'Tối ưu thuế vợ chồng' },
  'region-compare': { slug: 'luong-toi-thieu-vung', title: 'Lương tối thiểu vùng 2027 và thực nhận theo vùng', h1: 'So sánh lương theo vùng' },
  insurance: { slug: 'bao-hiem-xa-hoi', title: 'BHXH, BHYT, BHTN: mức đóng và trần đóng', h1: 'Chi tiết bảo hiểm bắt buộc' },
  'other-income': { slug: 'thue-thu-nhap-khac', title: 'Thuế cổ tức, chứng khoán, trúng thưởng, cho thuê', h1: 'Thuế các khoản thu nhập khác' },
  table: { slug: 'bieu-thue-tncn', title: 'Biểu thuế TNCN lũy tiến 5 bậc', h1: 'Biểu thuế lũy tiến từng phần' },
  'tax-history': { slug: 'lich-su-luat-thue', title: 'Lịch sử luật thuế TNCN từ 2007', h1: 'Lịch sử luật thuế' },
  'tax-calendar': { slug: 'lich-nop-thue', title: 'Lịch nộp thuế, hạn quyết toán', h1: 'Lịch thuế' },
  'salary-slip': { slug: 'phieu-luong', title: 'Tạo phiếu lương có thuế và bảo hiểm', h1: 'Tạo phiếu lương' },
  'tax-document': { slug: 'bao-cao-thue-tncn', title: 'Báo cáo thuế TNCN cả năm', h1: 'Báo cáo thuế TNCN' },
  'exemption-checker': { slug: 'thu-nhap-mien-thue', title: 'Tra cứu thu nhập được miễn thuế TNCN', h1: 'Thu nhập được miễn thuế' },
  'late-payment': { slug: 'tien-cham-nop-thue', title: 'Tính tiền chậm nộp thuế 0,03% mỗi ngày', h1: 'Tiền chậm nộp thuế' },
  'tax-deadline': { slug: 'han-nop-thue', title: 'Quản lý hạn nộp thuế của bạn', h1: 'Quản lý hạn nộp thuế' },
  'tax-treaty': { slug: 'hiep-dinh-thue', title: 'Tra cứu hiệp định tránh đánh thuế hai lần', h1: 'Hiệp định tránh đánh thuế hai lần' },
};

const ALL_TABS = TAB_GROUPS.flatMap((group) => group.tabs.map((tab) => tab.id));
const isTab = (id: string): id is TabType => (ALL_TABS as string[]).includes(id);

/** For <Link>, canonical and sitemap. */
export const toolPath = (tab: TabType): string =>
  TOOL_META[tab].slug ? `/tinh-thue/${TOOL_META[tab].slug}/` : '/tinh-thue/';

/** For plain <a> and history.pushState, which do not add the basePath themselves. */
export const toolHref = (tab: TabType): string => (process.env.NEXT_PUBLIC_BASE_PATH ?? '') + toolPath(tab);

/** Matches /tinh-thue/ and /tinh-thue/<slug>/, trailing slash optional, any basePath. */
export function tabFromPath(pathname: string): TabType | null {
  const match = pathname.match(/\/tinh-thue(?:\/([a-z0-9-]+))?\/?$/);
  if (!match) return null;
  return ALL_TABS.find((tab) => TOOL_META[tab].slug === (match[1] ?? '')) ?? null;
}

/**
 * The only place that understands tool URLs. The path decides the tab; the hash may only
 * pick a tab on /tinh-thue/ itself (links made before each tool had its own page).
 * Hash forms: #<tab>, #<tab>~<data>, #~<data>, #s=<data>.
 */
export function parseToolLocation(pathname: string, hash: string): { tab: TabType; encoded: string | null } | null {
  const pathTab = tabFromPath(pathname);
  if (!pathTab) return null;
  const content = hash.replace(/^#/, '');
  const tilde = content.indexOf('~');
  const hashTab = tilde >= 0 ? content.slice(0, tilde) : content;
  const encoded = content.startsWith('s=') ? content.slice(2) : tilde >= 0 ? content.slice(tilde + 1) : '';
  const tab = pathTab === 'calculator' && isTab(hashTab) ? hashTab : pathTab;
  return { tab, encoded: encoded || null };
}
