/**
 * Sổ thay đổi luật - một nguồn cho trang chủ, tab "2026 ⇄ 2027" và Lịch sử luật.
 * Module thuần (không 'use client', không import engine); golden law-changes.ts đối chiếu với engine.
 * Câu chữ không phụ thuộc hôm nay: trạng thái "Đang áp dụng / Còn N ngày" do LawStatus tính.
 */
import type { TabType } from './tabCatalog';

export type LawChangeTax =
  | 'wage' | 'insurance' | 'business' | 'vat' | 'corporate'
  | 'excise' | 'registration' | 'land' | 'import' | 'environment' | 'other';

// Thứ tự khóa = thứ tự hiển thị
export const LAW_CHANGE_TAX_LABELS: Record<LawChangeTax, string> = {
  wage: 'Thuế lương',
  insurance: 'Lương tối thiểu, bảo hiểm',
  business: 'Hộ kinh doanh',
  vat: 'Thuế GTGT',
  corporate: 'Thuế doanh nghiệp',
  excise: 'Tiêu thụ đặc biệt',
  registration: 'Lệ phí trước bạ',
  land: 'Thuế đất',
  import: 'Thuế nhập khẩu',
  environment: 'Bảo vệ môi trường',
  other: 'Thu nhập khác',
};

export interface LawChangeItem {
  label: string;
  before: string;
  after: string;
  affects: string;
  tax: LawChangeTax;
  tab?: TabType;
  basis?: string;
  pending?: string; // Condition still awaiting a legal document, shown as a stamp
  until?: string; // Last day the draft row or pending stamp is shown ('YYYY-MM-DD')
}

export interface LawChangeGroup {
  effective: string; // 'YYYY-MM-DD', tăng dần
  until?: string; // ngày cuối còn áp dụng, với quy định có thời hạn
  note: string;
  items: LawChangeItem[];
}

const PIT = 'Luật 109/2025/QH15';
const SCT = 'Luật 66/2025/QH15, sửa bởi Luật 09/2026/QH16';
const LAW_33 = 'Luật 33/2026/QH16';
const VAT_CUT = 'NQ 204/2025/QH15, NĐ 174/2025/NĐ-CP';
const WAGE_2027 = 'NĐ 399/2026/NĐ-CP';
const CUT_30 = 'NQ 43/2026/QH16, NĐ 398/2026/NĐ-CP';
const EPT = 'NQ 579/2018/UBTVQH14; mức giảm năm 2026 theo NQ 19/2026/QH16, NQ 43/2026/NQ-CP';

export const LAW_CHANGES: LawChangeGroup[] = [
  {
    effective: '2026-01-01',
    note: 'Áp dụng cho cả năm tính thuế 2026',
    items: [
      { label: 'Biểu thuế lũy tiến', before: '7 bậc, 35% từ 80tr', after: '5 bậc, 35% từ 100tr', affects: 'Mọi người làm công ăn lương', tax: 'wage', tab: 'table', basis: PIT },
      { label: 'Giảm trừ bản thân', before: '11.000.000 đ/tháng', after: '15.500.000 đ/tháng', affects: 'Mọi người nộp thuế TNCN', tax: 'wage', basis: 'NQ 110/2025/UBTVQH15' },
      { label: 'Giảm trừ người phụ thuộc', before: '4.400.000 đ/người', after: '6.200.000 đ/người', affects: 'Người nuôi con, cha mẹ già', tax: 'wage', basis: 'NQ 110/2025/UBTVQH15' },
      { label: 'Thu nhập tối đa của người phụ thuộc', before: '1tr/tháng', after: '3tr/tháng', affects: 'Cha mẹ có lương hưu thấp, con đi làm thêm', tax: 'wage' },
      { label: 'Hưu trí tự nguyện, BH nhân thọ', before: 'Trừ tối đa 1tr/tháng', after: 'Trừ tối đa 3tr/tháng', affects: 'Người tham gia bảo hiểm hưu trí, nhân thọ', tax: 'wage', basis: PIT },
      { label: 'Chi khám chữa bệnh, học phí', before: 'Không được trừ', after: 'Trừ đến 23tr + 24tr/năm', affects: 'Người tự quyết toán, có hóa đơn cho bản thân, người phụ thuộc', tax: 'wage', tab: 'annual-settlement', basis: PIT },
      { label: 'Lương làm thêm giờ, làm đêm', before: 'Miễn phần trả cao hơn giờ thường', after: 'Miễn toàn bộ', affects: 'Người làm tăng ca, ca đêm (trong giới hạn giờ và mức trả của luật lao động)', tax: 'wage', tab: 'overtime', basis: PIT },
      { label: 'Trợ cấp thôi việc, mất việc', before: 'Miễn trong mức luật định', after: 'Miễn cả phần vượt', affects: 'Người nghỉ việc; phần vượt mức luật định phải ghi trong quy chế, hợp đồng hoặc thỏa ước', tax: 'wage', tab: 'severance', basis: PIT },
      { label: 'Lương tối thiểu vùng I', before: '4.960.000 đ', after: '5.310.000 đ', affects: 'Lao động lương thấp; trần BHTN tăng theo', tax: 'insurance', tab: 'insurance', basis: 'NĐ 293/2025/NĐ-CP' },
      { label: 'Hộ, cá nhân kinh doanh', before: 'Miễn thuế đến 100tr/năm', after: 'Miễn thuế đến 1 tỷ/năm', affects: 'Hộ kinh doanh, bán hàng online, cho thuê nhà', tax: 'business', tab: 'household-business', basis: 'NĐ 141/2026/NĐ-CP' },
      { label: 'Thuế thu nhập của hộ kinh doanh, doanh nghiệp nhỏ', before: 'Không giảm', after: 'Giảm 30% kỳ 2026, 2027', affects: 'Hộ kinh doanh, doanh nghiệp có doanh thu đến 10 tỷ/năm', tax: 'business', tab: 'household-business', basis: CUT_30 },
      { label: 'Lệ phí môn bài', before: '300.000 đ – 3tr/năm', after: 'Bãi bỏ', affects: 'Hộ kinh doanh, doanh nghiệp', tax: 'business' },
    ],
  },
  {
    effective: '2026-07-01',
    note: 'Trần bảo hiểm mới, ngưỡng khấu trừ mới và một số khoản thu nhập mới',
    items: [
      { label: 'Trần đóng BHXH, BHYT', before: '46,8tr (lương cơ sở 2,34tr)', after: '50,6tr (lương cơ sở 2,53tr)', affects: 'Ai lương trên 46,8tr/tháng: đóng thêm, thực nhận giảm', tax: 'insurance', tab: 'insurance', basis: 'NĐ 161/2026/NĐ-CP' },
      { label: 'Tiền ăn giữa ca trả bằng tiền', before: 'Theo quy chế công ty', after: 'Miễn tối đa 1,2tr/tháng', affects: 'Người nhận tiền ăn trưa kèm lương', tax: 'wage', tab: 'calculator' },
      { label: 'Khấu trừ 10% thu nhập vãng lai', before: 'Từ 2tr/lần', after: 'Từ 5tr/lần', affects: 'Cộng tác viên, người làm hợp đồng dưới 3 tháng', tax: 'wage', tab: 'withholding-tax' },
      { label: 'Ngưỡng thuế theo từng lần nhận', before: 'Miễn phần dưới 10tr', after: 'Miễn phần dưới 20tr', affects: 'Trúng thưởng, thừa kế, quà tặng, bản quyền', tax: 'other', tab: 'other-income', basis: PIT },
      { label: 'Tài sản số (tiền mã hóa)', before: 'Chưa quy định', after: '0,1% giá trị mỗi lần bán', affects: 'Người bán tài sản số', tax: 'other', tab: 'crypto-tax', basis: PIT },
      { label: 'Vàng miếng', before: 'Không chịu thuế', after: 'Chưa thu, chờ Chính phủ quy định', affects: 'Người mua bán vàng miếng (luật quy định 0,1%, chờ nghị định về ngưỡng và thời điểm thu)', tax: 'other', tab: 'gold-tax', basis: PIT },
      { label: 'Tên miền .vn, tín chỉ carbon, biển số đấu giá', before: 'Chưa quy định riêng', after: '5% phần vượt 20tr mỗi lần', affects: 'Người chuyển nhượng các tài sản này', tax: 'other', tab: 'special-income', basis: PIT },
    ],
  },
  {
    effective: '2026-08-15',
    until: '2027-02-28',
    note: 'Giảm cho công dân có định danh điện tử mức 2, khai và nộp điện tử; hết ngày 28/02/2027',
    items: [
      { label: 'Trước bạ nhà, đất nhận chuyển nhượng', before: '0,5%', after: '0,45%', affects: 'Mỗi loại tài sản một lần trong năm, giảm tối đa 12.650.000 đ', tax: 'registration', tab: 'registration-fee', basis: 'TT 117/2026/TT-BTC, NQ 66.22/2026/NQ-CP' },
      { label: 'Trước bạ ô tô đến 9 chỗ, lần 2 trở đi', before: '2%', after: '1%', affects: 'Mỗi loại tài sản một lần trong năm, giảm tối đa 12.650.000 đ', tax: 'registration', tab: 'registration-fee', basis: 'TT 117/2026/TT-BTC, NQ 66.22/2026/NQ-CP' },
      { label: 'Trước bạ xe máy, lần 2 trở đi', before: '1%', after: '0%', affects: 'Mỗi loại tài sản một lần trong năm, giảm tối đa 12.650.000 đ', tax: 'registration', tab: 'registration-fee', basis: 'TT 117/2026/TT-BTC, NQ 66.22/2026/NQ-CP' },
    ],
  },
  {
    effective: '2026-11-01',
    until: '2027-03-31',
    note: 'Giảm tạm thời cho xăng, hết ngày 31/3/2027',
    items: [
      { label: 'Tiêu thụ đặc biệt xăng', before: '10% (E5 8%, E10 7%)', after: '0% đến hết 31/3/2027', affects: 'Người đổ xăng', tax: 'excise', tab: 'excise-tax', basis: 'NQ 45/2026/NQ-CP' },
    ],
  },
  {
    effective: '2027-01-01',
    note: 'Đợt đổi lớn đầu năm 2027',
    items: [
      { label: 'Lương tối thiểu vùng I', before: '5.310.000 đ', after: '5.700.000 đ', affects: 'Người đang hưởng lương tối thiểu vùng I được tăng ít nhất 390.000 đ/tháng', tax: 'insurance', tab: 'insurance', basis: WAGE_2027 },
      { label: 'Trần đóng BHTN vùng I', before: '106,2tr', after: '114tr', affects: 'Người lương trên 106,2tr/tháng: đóng thêm tối đa 78.000 đ', tax: 'insurance', tab: 'region-compare', basis: WAGE_2027 },
      { label: 'GTGT hàng hóa, dịch vụ thuộc diện giảm', before: '8%', after: '10%', affects: 'Người mua hàng, dịch vụ thuộc diện giảm còn 8% đến hết 31/12/2026', tax: 'vat', tab: 'vat', basis: VAT_CUT },
      { label: 'GTGT hộ kinh doanh theo tỷ lệ', before: 'Giảm 20% mức tỷ lệ', after: 'Hết giảm', affects: 'Hộ kinh doanh ngành thuộc diện giảm GTGT đến hết 31/12/2026', tax: 'vat', tab: 'household-business', basis: VAT_CUT },
      { label: 'GTGT xăng dầu', before: 'Không phải kê khai, tính nộp', after: '10%', affects: 'Người mua xăng, dầu', tax: 'vat', tab: 'environment-tax', basis: 'NQ 19/2026/QH16, NQ 43/2026/NQ-CP (hết 31/12/2026)' },
      { label: 'Hộ kinh doanh chọn nộp theo tỷ lệ % doanh thu', before: 'Đến 3 tỷ/năm', after: 'Đến 10 tỷ/năm', affects: 'Hộ kinh doanh doanh thu trên 3 đến 10 tỷ/năm', tax: 'business', tab: 'household-business', basis: LAW_33 },
      { label: 'Doanh nghiệp chọn nộp theo tỷ lệ % doanh thu', before: 'Đến 3 tỷ và không xác định được chi phí', after: 'Đến 10 tỷ, tự chọn', affects: 'Doanh nghiệp doanh thu đến 10 tỷ/năm', tax: 'corporate', tab: 'corporate-tax', basis: LAW_33 },
      { label: 'Suất ăn cho trường học, bệnh viện: hộ, cá nhân', before: 'Chịu thuế TNCN', after: 'Miễn thuế TNCN', affects: 'Hộ, cá nhân nấu suất ăn cho cơ sở giáo dục, khám chữa bệnh', tax: 'business', tab: 'household-business', basis: LAW_33 },
      { label: 'Suất ăn cho trường học, bệnh viện: doanh nghiệp', before: 'Chịu thuế TNDN', after: 'Miễn thuế TNDN phần suất ăn', affects: 'Doanh nghiệp cung cấp suất ăn cho cơ sở giáo dục, khám chữa bệnh', tax: 'corporate', tab: 'corporate-tax', basis: LAW_33 },
      { label: 'Bia, rượu từ 20 độ', before: '65%', after: '70%', affects: 'Người mua bia, rượu mạnh', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Rượu dưới 20 độ', before: '35%', after: '40%', affects: 'Người mua rượu vang, rượu nhẹ', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Thuốc lá điếu', before: '75%', after: '75% + 2.000 đ/bao', affects: 'Người hút thuốc', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Nước giải khát có đường (trên 5 g/100 ml)', before: '0%', after: '8%', affects: 'Người mua nước ngọt', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Xe pick-up cabin kép, VAN đến 2.500 cm³', before: '15%', after: '18%', affects: 'Người mua xe bán tải, xe VAN', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Bảo vệ môi trường: xăng', before: '0 đ', after: '4.000 đ/lít', affects: 'Người đổ xăng', tax: 'environment', tab: 'environment-tax', basis: EPT, pending: 'Chờ nghị quyết', until: '2027-03-31' },
      { label: 'Bảo vệ môi trường: dầu diesel', before: '0 đ', after: '2.000 đ/lít', affects: 'Xe tải, xe chạy dầu, người vận tải', tax: 'environment', tab: 'environment-tax', basis: EPT, pending: 'Chờ nghị quyết', until: '2027-03-31' },
      { label: 'Bảo vệ môi trường: dầu nhờn', before: '1.000 đ/lít', after: '2.000 đ/lít', affects: 'Người thay dầu xe, máy', tax: 'environment', tab: 'environment-tax', basis: EPT },
      { label: 'Thuế đất phi nông nghiệp: thêm diện miễn', before: 'Chưa miễn', after: 'Miễn', affects: 'Đất giáo dục; đất ở trong hạn mức của người dân tộc thiểu số vùng dân tộc thiểu số, miền núi', tax: 'land', tab: 'land-tax', basis: 'VBHN 190/VBHN-VPQH' },
    ],
  },
  {
    effective: '2027-02-01',
    until: '2027-12-31',
    note: 'Mức giảm áp dụng đến hết 31/12/2027',
    items: [
      { label: 'Bảo hiểm phía công ty đóng', before: '21,5%', after: '21,3%', affects: 'Người sử dụng lao động: quỹ tai nạn lao động giảm từ 0,5% còn 0,3%', tax: 'insurance', tab: 'employer-cost', basis: 'NĐ 424/2026/NĐ-CP' },
    ],
  },
  {
    effective: '2027-03-01',
    note: 'Hàng mua qua sàn và ô tô điện',
    items: [
      { label: 'Miễn thuế nhập khẩu hàng mua qua sàn từ nước ngoài', before: 'Đơn đến 1tr hoặc thuế đến 100.000 đ', after: 'Đơn đến 1tr và tổng được miễn đến 48tr/năm', affects: 'Người mua hàng nước ngoài qua sàn thương mại điện tử (vẫn nộp GTGT)', tax: 'import', tab: 'import-tax', basis: 'NĐ 417/2026/NĐ-CP' },
      { label: 'Trước bạ ô tô điện lần đầu', before: '0% đến 28/02/2027', after: '0% đến hết 31/12/2030', affects: 'Người mua ô tô điện mới', tax: 'registration', tab: 'registration-fee', basis: 'NĐ 202/2026/NĐ-CP' },
    ],
  },
  {
    effective: '2027-04-01',
    note: 'Hết đợt giảm thuế xăng',
    items: [
      { label: 'Tiêu thụ đặc biệt xăng', before: '0%', after: '10% (E5 8%, E10 7%)', affects: 'Người đổ xăng', tax: 'excise', tab: 'excise-tax', basis: 'NQ 45/2026/NQ-CP' },
    ],
  },
  {
    effective: '2027-07-01',
    note: 'Đất bỏ hoang chịu mức mới',
    items: [
      { label: 'Đất ở, đất kinh doanh bỏ hoang', before: '0,15%', after: '0,2%, không áp dụng hạn mức', affects: 'Chủ đất để hoang', tax: 'land', tab: 'land-tax', basis: 'VBHN 190/VBHN-VPQH' },
    ],
  },
  {
    effective: '2028-01-01',
    note: 'Hết ưu đãi có thời hạn, lộ trình thuế tiếp tục tăng',
    items: [
      { label: 'Giảm 30% thuế thu nhập hộ kinh doanh, doanh nghiệp nhỏ', before: 'Giảm 30% kỳ 2026, 2027', after: 'Hết giảm', affects: 'Hộ kinh doanh, doanh nghiệp doanh thu đến 10 tỷ/năm', tax: 'business', tab: 'household-business', basis: CUT_30 },
      { label: 'Bảo hiểm phía công ty đóng', before: '21,3%', after: '21,5%', affects: 'Người sử dụng lao động', tax: 'insurance', tab: 'employer-cost', basis: 'NĐ 424/2026/NĐ-CP' },
      { label: 'Giá đất tính thuế', before: 'Theo chu kỳ cũ', after: 'Theo bảng giá đất mới', affects: 'Người có đất ở, chung cư: tiền thuế có thể tăng mạnh', tax: 'land', tab: 'land-tax', basis: 'VBHN 190/VBHN-VPQH' },
      { label: 'Bia, rượu từ 20 độ', before: '70%', after: '75%', affects: 'Người mua bia, rượu mạnh', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Thuốc lá điếu: mức thu thêm mỗi bao', before: '2.000 đ', after: '4.000 đ', affects: 'Người hút thuốc', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Nước giải khát có đường (trên 5 g/100 ml)', before: '8%', after: '10%', affects: 'Người mua nước ngọt', tax: 'excise', tab: 'excise-tax', basis: SCT },
    ],
  },
  {
    effective: '2031-01-01',
    note: 'Hết ưu đãi cho ô tô điện',
    items: [
      { label: 'Tiêu thụ đặc biệt ô tô điện đến 9 chỗ', before: '3%', after: '11%', affects: 'Người mua ô tô điện', tax: 'excise', tab: 'excise-tax', basis: SCT },
      { label: 'Trước bạ ô tô điện lần đầu', before: '0%', after: 'Mức chung, từ 10%, nếu không gia hạn', affects: 'Người mua ô tô điện mới', tax: 'registration', tab: 'registration-fee', basis: 'NĐ 202/2026/NĐ-CP' },
      { label: 'Bia, rượu từ 20 độ', before: '85%', after: '90%', affects: 'Người mua bia, rượu mạnh', tax: 'excise', tab: 'excise-tax', basis: SCT },
    ],
  },
];

// Chưa ban hành: chỉ hiển thị, không đưa vào phép tính
export const LAW_DRAFTS: LawChangeItem[] = [
  { label: 'Bảo hiểm y tế', before: '4,5%', after: 'Dự kiến 5,1% từ 01/07/2027', affects: 'Người lao động: dự kiến đóng 1,7% thay vì 1,5%', tax: 'insurance' },
  { label: 'Ngưỡng miễn thuế hàng nhập nhỏ lẻ', before: '1tr/đơn', after: 'Dự kiến 100.000 đ/lần', affects: 'Người mua hàng nước ngoài', tax: 'import' },
  { label: 'Thuế xăng dầu từ 01/01 đến 31/3/2027', before: 'Bảo vệ môi trường 4.000 đ/lít xăng, 2.000 đ/lít diesel; GTGT 10%', after: 'Dự kiến GTGT 10%; bảo vệ môi trường giữ 0 đ (phương án Bộ Tài chính chọn) hoặc xăng 1.000 đ/lít, dầu 0 đ', affects: 'Người mua xăng, dầu. Bộ Tài chính ước tính xăng tăng 1.900–3.000, dầu 2.400 đ/lít', tax: 'environment', until: '2027-03-31' },
];

export const LAW_UNCHANGED_2027: string[] = [
  'Biểu thuế lương 5 bậc, từ 5% đến 35%',
  'Giảm trừ bản thân 15,5tr, người phụ thuộc 6,2tr mỗi tháng',
  'Trần đóng BHXH, BHYT 50,6tr',
  'Người lao động đóng bảo hiểm 10,5%',
  'Ngưỡng miễn thuế hộ kinh doanh 1 tỷ/năm',
  'Thuế suất thuế thu nhập doanh nghiệp 15%, 17%, 20%',
];

/** 'YYYY-MM-DD' theo giờ địa phương (new Date(iso) hiểu là UTC) */
export const parseLocalDate = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** One-line summary of a change, keeping the pending condition when there is one */
export const formatChange = ({ label, before, after, pending }: LawChangeItem): string =>
  `${label}: ${before} → ${after}${pending ? ` (theo luật, ${pending.toLowerCase()})` : ''}`;

export const formatViDate = (iso: string): string => iso.split('-').reverse().join('/');

export const isEffective = (iso: string, now: Date): boolean => now >= parseLocalDate(iso);

/** "Còn N ngày" (trên 366 ngày: "Còn N năm"), "Đang áp dụng" hoặc "Đã hết hạn" tại thời điểm now */
export const lawStatus = ({ effective, until }: Pick<LawChangeGroup, 'effective' | 'until'>, now: Date): string => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (until && today > parseLocalDate(until)) return 'Đã hết hạn';
  if (isEffective(effective, now)) return 'Đang áp dụng';
  const days = Math.round((parseLocalDate(effective).getTime() - today.getTime()) / 86_400_000);
  return days > 366 ? `Còn ${Math.floor(days / 365)} năm` : `Còn ${days} ngày`;
};
