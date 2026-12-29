/**
 * Lede (also the meta description) and FAQ of each tool page.
 * Every number has a source in the `// src:` comment of its entry; examples were run through the engines.
 * Wording uses absolute dates only, so the static export stays correct without a redeploy.
 */
// ponytail: static import ships all copy in the tools bundle; split per route if it grows past ~20 KB gz
import type { TabType } from './tabCatalog';

export interface ToolContent {
  lede: string;
  faq: { q: string; a: string }[];
}

export const TOOL_CONTENT: Record<TabType, ToolContent> = {
  // src: calculateNewTax 29/12/2026, zone I, full insurance (15,5tr / 0,895; 21,7tr / 0,895); spec-2027 A
  calculator: {
    lede: 'Lương của bạn chịu bao nhiêu thuế và bảo hiểm? Nhập lương gộp, số người phụ thuộc, vùng lương để xem từng khoản trừ và tiền thực nhận.',
    faq: [
      { q: 'Lương bao nhiêu thì phải đóng thuế thu nhập cá nhân?',
        a: 'Đóng đủ bảo hiểm trên toàn bộ lương, không có khoản giảm trừ khác: lương gộp trên khoảng 17,3 triệu đồng mỗi tháng nếu không có người phụ thuộc, trên khoảng 24,2 triệu đồng nếu có một người.' },
      { q: 'Lương 20 triệu đóng thuế bao nhiêu?',
        a: '120.000 đồng mỗi tháng nếu không có người phụ thuộc, sau khi trừ 2.100.000 đồng bảo hiểm và 15,5 triệu đồng giảm trừ bản thân. Có một người phụ thuộc thì không phải nộp.' },
      { q: 'Lương 50 triệu đóng thuế bao nhiêu?',
        a: 'Không có người phụ thuộc: thuế 2.425.000 đồng, thực nhận 42.325.000 đồng mỗi tháng. Có một người phụ thuộc: thuế 1.805.000 đồng. Tính với bảo hiểm đóng đủ trên lương, biểu thuế 5 bậc.' },
    ],
  },
  // src: spec 2.8 sample; calculateNewTax; spec-2027 A
  'gross-net': {
    lede: 'Nhập lương gộp để ra lương thực nhận, hoặc nhập lương thực nhận để ra lương gộp cần đàm phán. Đã trừ bảo hiểm và thuế theo từng mốc luật.',
    faq: [
      { q: 'Lương GROSS và lương NET khác nhau thế nào?',
        a: 'GROSS là lương ghi trên hợp đồng, chưa trừ gì. NET là tiền về tài khoản sau khi trừ 10,5% bảo hiểm bắt buộc phần người lao động và thuế thu nhập cá nhân.' },
      { q: 'Lương 30 triệu GROSS thì thực nhận bao nhiêu?',
        a: 'Vùng I, không có người phụ thuộc, đóng đủ bảo hiểm, theo biểu thuế 5 bậc: 26.215.000 đồng mỗi tháng sau khi trừ 3.150.000 đồng bảo hiểm và 635.000 đồng thuế.' },
      { q: 'Vì sao cùng lương GROSS mà NET mỗi người một khác?',
        a: 'Vì số người phụ thuộc (mỗi người giảm trừ 6,2 triệu đồng một tháng), mức lương đóng bảo hiểm và các khoản phụ cấp miễn thuế khác nhau.' },
    ],
  },
  // src: overtimeCalculator (BLLĐ Điều 98, 107; Luật 109/2025 Điều 4.8; NĐ 253/2026 Điều 26)
  overtime: {
    lede: 'Tiền làm thêm ngày thường, ngày nghỉ, lễ Tết và ca đêm: khai số giờ từng loại để biết được trả bao nhiêu, phần nào miễn thuế.',
    faq: [
      { q: 'Tiền tăng ca có phải đóng thuế thu nhập cá nhân không?',
        a: 'Từ kỳ tính thuế 2026, tiền làm thêm giờ, làm đêm đúng quy định của luật lao động được miễn toàn bộ. Phần vượt số giờ làm thêm tối đa mà luật cho phép vẫn chịu thuế.' },
      { q: 'Làm thêm ngày lễ, Tết được trả bao nhiêu phần trăm lương?',
        a: 'Ít nhất 300% tiền lương giờ, chưa kể tiền lương của chính ngày lễ đối với người hưởng lương ngày. Ngày thường ít nhất 150%, ngày nghỉ hằng tuần ít nhất 200%.' },
    ],
  },
  // src: annualSettlementCalculator; law-delta A.5 (deadline table), B5 (NĐ 252/2026 Điều 10.5, 32.2.a)
  'annual-settlement': {
    lede: 'Gom lương, thưởng và thuế đã khấu trừ của cả năm để biết phải nộp thêm hay được hoàn, có tính giảm trừ người phụ thuộc, y tế, học phí.',
    faq: [
      { q: 'Hạn tự quyết toán thuế thu nhập cá nhân kỳ 2026 là ngày nào?',
        a: 'Cá nhân tự quyết toán: chậm nhất ngày 04/5/2027, do 30/4 và 03/5 là ngày nghỉ. Công ty quyết toán, kể cả quyết toán thay người lao động: chậm nhất ngày 31/3/2027.' },
      { q: 'Quyết toán thiếu vài chục nghìn đồng có phải nộp không?',
        a: 'Số thuế phải nộp thêm từ 50.000 đồng trở xuống được miễn, nhưng bạn vẫn phải nộp hồ sơ quyết toán để cơ quan thuế xác định miễn.' },
      { q: 'Tiền khám chữa bệnh và học phí được trừ thuế tối đa bao nhiêu?',
        a: 'Từ kỳ 2026: chi khám chữa bệnh tối đa 23 triệu đồng, học phí và đào tạo tối đa 24 triệu đồng mỗi năm. Phải có chứng từ và chỉ được trừ khi tự quyết toán.' },
    ],
  },
  // src: calculateBonusComparison 30tr + 30tr, zone I, 0 dependents (same result for 2026 and 2027); law-delta A.6 (bonusCalculator, Luật 109/2025 Điều 8.3)
  'bonus-calculator': {
    lede: 'Thưởng Tết làm thuế tăng bao nhiêu? Nhập lương tháng và các khoản thưởng để xem số tạm khấu trừ và thuế thật sau quyết toán.',
    faq: [
      { q: 'Thưởng tháng 13 bằng 30 triệu thì đóng thuế bao nhiêu?',
        a: 'Với lương 30 triệu, không người phụ thuộc, đóng đủ bảo hiểm: thuế cả năm tăng 3.000.000 đồng. Tháng nhận thưởng công ty có thể tạm khấu trừ tới 4.135.000 đồng, phần dư được hoàn hoặc bù trừ.' },
      { q: 'Thưởng Tết trả trong tháng 01/2027 thì tính thuế vào năm nào?',
        a: 'Kỳ 2027, vì thưởng tính vào năm được trả. Trả trong tháng 12/2026 thì thuộc kỳ 2026. Biểu thuế và giảm trừ gia cảnh của hai kỳ giống nhau.' },
    ],
  },
  // src: esopCalculator (NĐ 253/2026 Điều 50.3.a, 54; Luật 109/2025 Điều 13.2)
  'esop-calculator': {
    lede: 'Bán cổ phiếu ESOP, cổ phiếu thưởng thì nộp những thuế gì? Nhập số cổ phiếu, giá mua, giá bán và lương để ước tính số còn lại.',
    faq: [
      { q: 'Nhận cổ phiếu ESOP đã phải đóng thuế chưa?',
        a: 'Chưa. Thuế phát sinh khi bạn bán: phần thu nhập từ tiền lương được khấu trừ 10% rồi quyết toán theo biểu lũy tiến, cộng thêm 0,1% giá bán như chuyển nhượng chứng khoán.' },
      { q: 'Bán cổ phiếu thưởng tính thu nhập chịu thuế theo giá nào?',
        a: 'Ưu tiên số tiền công ty ghi sổ kế toán. Không xác định được thì lấy số lượng nhân mệnh giá; nếu giá bán thấp hơn mệnh giá thì theo giá thị trường lúc bán.' },
    ],
  },
  // src: foreignerTaxCalculator (Luật 109/2025 Điều 2, 21; NĐ 253/2026 Điều 4, 8.2.h)
  'foreigner-tax': {
    lede: 'Dành cho người nước ngoài làm việc ở Việt Nam: xác định cư trú theo số ngày, khai lương, phụ cấp tiền nhà, học phí để tính thuế.',
    faq: [
      { q: 'Người nước ngoài ở Việt Nam bao nhiêu ngày thì được coi là cư trú thuế?',
        a: 'Có mặt từ 183 ngày trở lên trong năm dương lịch hoặc 12 tháng liên tục, hoặc có nơi ở thường xuyên tại Việt Nam. Không cư trú thì nộp 20% trên tiền lương, không được giảm trừ gia cảnh.' },
      { q: 'Tiền thuê nhà công ty trả cho chuyên gia nước ngoài có chịu thuế không?',
        a: 'Có, nhưng chỉ tính tối đa 15% tổng thu nhập chịu thuế tại công ty (chưa gồm tiền nhà). Phần vượt không tính vào thu nhập chịu thuế.' },
    ],
  },
  // src: securitiesTaxCalculator (Luật 109/2025 Điều 5, 13.2; NĐ 253/2026 Điều 43)
  securities: {
    lede: 'Thuế khi bán cổ phiếu, chứng chỉ quỹ, trái phiếu và khi nhận cổ tức, lãi trái phiếu. Nhập từng lệnh, từng khoản để cộng tổng.',
    faq: [
      { q: 'Bán cổ phiếu bị lỗ có phải nộp thuế không?',
        a: 'Có. Thuế chuyển nhượng chứng khoán bằng 0,1% giá bán của từng lần, không phân biệt lãi hay lỗ.' },
      { q: 'Bán chứng chỉ quỹ mở giữ trên 2 năm có được miễn thuế không?',
        a: 'Có. Chứng chỉ quỹ mở nắm giữ từ đủ 2 năm kể từ ngày mua, bán từ ngày 01/7/2026, được miễn thuế thu nhập cá nhân.' },
    ],
  },
  // src: rentalIncomeTaxCalculator (Luật 109/2025 Điều 7.4; NĐ 141/2026; NĐ 398/2026)
  rental: {
    lede: 'Cho thuê nhà, mặt bằng, đất: khai tiền thuê và số tháng của từng hợp đồng để tính thuế GTGT, thuế thu nhập cá nhân cả năm.',
    faq: [
      { q: 'Cho thuê nhà 10 triệu một tháng có phải nộp thuế không?',
        a: 'Không, nếu đó là doanh thu kinh doanh duy nhất: 120 triệu đồng một năm thấp hơn ngưỡng 1 tỷ đồng áp dụng từ kỳ tính thuế 2026.' },
      { q: 'Tiền cho thuê trên 1 tỷ một năm thì tính thuế thế nào?',
        a: 'Thuế GTGT 5% trên toàn bộ doanh thu, thuế thu nhập cá nhân 5% trên phần vượt 1 tỷ đồng. Kỳ 2026 và 2027, thuế thu nhập cá nhân được giảm 30% nếu tổng doanh thu kinh doanh không quá 10 tỷ.' },
    ],
  },
  // src: calculateBusinessLinesTax (2 tỷ, distribution, 2026: VAT 16tr, PIT 3,5tr); NĐ 68/2026 Điều 4.5.d; CV 9929/CT-QLNT (law-delta A9)
  'household-business': {
    lede: 'Hộ, cá nhân kinh doanh: nhập doanh thu, chi phí theo ngành nghề để so thuế theo tỷ lệ doanh thu với thuế theo lợi nhuận.',
    faq: [
      { q: 'Hộ kinh doanh doanh thu bao nhiêu thì phải nộp thuế?',
        a: 'Doanh thu cả năm trên 1 tỷ đồng. Từ 1 tỷ trở xuống không nộp thuế thu nhập cá nhân, thuế GTGT, nhưng phải thông báo doanh thu với cơ quan thuế.' },
      { q: 'Bán tạp hóa doanh thu 2 tỷ năm 2026 nộp bao nhiêu thuế?',
        a: 'Theo tỷ lệ doanh thu: thuế GTGT 16 triệu (0,8%), thuế thu nhập cá nhân 3,5 triệu (0,5% phần vượt 1 tỷ, đã giảm 30%). Tổng 19,5 triệu đồng.' },
      { q: 'Doanh thu năm 2026 vượt 3 tỷ có phải đổi cách tính thuế ngay không?',
        a: 'Không, nếu từ đầu năm 2026 bạn đã chọn tỷ lệ % trên doanh thu: được giữ đến hết năm (Công văn 9929/CT-QLNT). Từ kỳ 2027, chỉ khi trên 10 tỷ mới bắt buộc tính theo thu nhập.' },
    ],
  },
  // src: withholdingTaxCalculator; taxCalculator CASUAL_WITHHOLDING_THRESHOLD_2026, PER_TRANSACTION_THRESHOLD_2026
  'withholding-tax': {
    lede: 'Một khoản chi trả bị giữ lại bao nhiêu thuế? Chọn loại thu nhập, tình trạng cư trú và số tiền; có cả thuế nhà thầu cá nhân nước ngoài.',
    faq: [
      { q: 'Thu nhập vãng lai từ bao nhiêu thì bị khấu trừ 10%?',
        a: 'Từ 5 triệu đồng mỗi lần chi trả, áp dụng từ ngày 01/7/2026, với người cư trú không ký hợp đồng lao động hoặc ký dưới 3 tháng.' },
      { q: 'Trúng thưởng bao nhiêu thì bị trừ thuế?',
        a: 'Phần vượt 20 triệu đồng mỗi lần trúng chịu thuế 10% (từ ngày 01/7/2026). Ví dụ trúng 120 triệu đồng thì thuế là 10 triệu đồng.' },
    ],
  },
  // src: multiSourceIncomeCalculator (Luật 109/2025 Điều 7, 8, 9; NĐ 141/2026)
  'multi-source-income': {
    lede: 'Vừa có lương, vừa làm ngoài, cho thuê hay đầu tư? Liệt kê từng nguồn để biết thuế của mỗi khoản và tổng thuế cả năm.',
    faq: [
      { q: 'Có lương ở hai công ty thì tính thuế thế nào?',
        a: 'Tiền lương mọi nơi được cộng lại, tính theo biểu lũy tiến khi quyết toán; giảm trừ bản thân chỉ tính một lần. Vì vậy thường phải nộp thêm so với số hai công ty đã khấu trừ riêng.' },
      { q: 'Vừa đi làm công ty vừa bán hàng online thì nộp thuế ra sao?',
        a: 'Hai khoản tính riêng. Lương theo biểu lũy tiến; bán hàng là thu nhập kinh doanh, doanh thu cả năm từ 1 tỷ đồng trở xuống thì không phải nộp thuế.' },
    ],
  },
  // src: contentCreatorTaxCalculator (PIT 5% digital content, 2% affiliate; threshold 1 tỷ)
  'content-creator': {
    lede: 'Kênh YouTube, TikTok, tiếp thị liên kết: nhập thu nhập từng tháng, từng nền tảng để xem thuế phải nộp và khoản đã bị khấu trừ.',
    faq: [
      { q: 'Làm YouTube, TikTok thu nhập bao nhiêu thì phải đóng thuế?',
        a: 'Từ kỳ 2026, khi tổng doanh thu cả năm trên 1 tỷ đồng. Từ 1 tỷ trở xuống không nộp thuế thu nhập cá nhân, thuế GTGT, nhưng phải thông báo doanh thu.' },
      { q: 'Thuế hoa hồng affiliate có giống thuế quảng cáo trên YouTube không?',
        a: 'Không. Trên ngưỡng 1 tỷ, thuế thu nhập cá nhân là 2% với hoa hồng tiếp thị liên kết, 5% với nội dung số và quảng cáo số, tính trên phần doanh thu vượt ngưỡng.' },
    ],
  },
  // src: cryptoTaxCalculator (Luật 109/2025 Điều 19.2; NĐ 253/2026 Điều 16.4, 62.2)
  'crypto-tax': {
    lede: 'Nhập lệnh mua, bán, hoán đổi coin hay tài sản số khác để tính thuế 0,1% trên từng lần chuyển nhượng và xem theo từng loại tài sản.',
    faq: [
      { q: 'Bán tiền mã hóa bị lỗ có phải nộp thuế không?',
        a: 'Có. Từ ngày 01/7/2026, thuế bằng 0,1% giá trị mỗi lần chuyển nhượng, không phân biệt lãi hay lỗ.' },
      { q: 'Mua coin hoặc chuyển giữa các ví của mình có chịu thuế không?',
        a: 'Không. Chỉ lệnh bán hoặc hoán đổi là chuyển nhượng và chịu thuế; hoán đổi tính theo giá trị tài sản đem đổi.' },
    ],
  },
  // src: goldTaxCalculator header (Luật 109/2025 Điều 19.2; Bộ Tài chính 30/6/2026)
  'gold-tax': {
    lede: 'Ghi lại các lần mua, bán vàng miếng để xem lãi lỗ và ước tính số thuế nếu áp dụng mức 0,1% trên giá bán theo luật.',
    faq: [
      { q: 'Bán vàng miếng SJC có phải đóng thuế không?',
        a: 'Luật quy định 0,1% giá bán, nhưng còn chờ nghị định về ngưỡng và thời điểm thu. Ngày 30/6/2026, Bộ Tài chính xác nhận chưa thu.' },
      { q: 'Bán vàng nhẫn, vàng trang sức có bị tính thuế không?',
        a: 'Không thuộc diện này. Thuế chuyển nhượng 0,1% trong luật chỉ áp dụng cho vàng miếng; nhẫn tròn trơn và trang sức không phải vàng miếng.' },
    ],
  },
  // src: specialIncomeTaxCalculator (Luật 109/2025 Điều 19.1; NĐ 253/2026 Điều 62.1)
  'special-income': {
    lede: 'Chuyển nhượng tên miền .vn, tín chỉ các-bon hoặc biển số xe trúng đấu giá: nhập số tiền một lần nhận để tính thuế 5%.',
    faq: [
      { q: 'Bán tên miền .vn được 100 triệu thì nộp thuế bao nhiêu?',
        a: '4 triệu đồng: 5% của 80 triệu đồng, tức phần vượt 20 triệu đồng mỗi lần chuyển nhượng (áp dụng từ ngày 01/7/2026).' },
      { q: 'Bán xe kèm biển số trúng đấu giá thì tính thuế trên số tiền nào?',
        a: 'Lấy giá chuyển nhượng trừ giá trị còn lại của xe theo giá tính lệ phí trước bạ, trừ tiếp 20 triệu đồng, phần còn lại chịu thuế 5%.' },
    ],
  },
  // src: incomeSummaryCalculator header
  'income-summary': {
    lede: 'Ghi từng khoản thu theo tháng: lương, thưởng, kinh doanh, đầu tư, trúng thưởng. Trang cộng lại thu nhập, thuế và tiền còn lại cả năm.',
    faq: [
      { q: 'Những khoản nào được cộng chung để tính thuế lũy tiến?',
        a: 'Tiền lương, thưởng và thù lao dịch vụ của người không đăng ký kinh doanh. Cổ tức, chứng khoán, trúng thưởng, chuyển nhượng nhà đất tính riêng theo thuế suất của từng loại.' },
      { q: 'Giảm trừ gia cảnh cả năm 2026 là bao nhiêu?',
        a: 'Bản thân 186 triệu đồng (15,5 triệu nhân 12 tháng). Mỗi người phụ thuộc thêm 6,2 triệu đồng cho mỗi tháng được đăng ký, tối đa 74,4 triệu đồng một năm.' },
    ],
  },
  // src: realEstateTransferTaxCalculator (Luật 109/2025 Điều 4.2, 14; NĐ 253/2026 Điều 19; ONLY_HOME_MIN_DAYS 183; NĐ 10/2022)
  'real-estate': {
    lede: 'Bán, tặng cho hay để thừa kế nhà đất: nhập giá trị, quan hệ hai bên để biết thuế thu nhập cá nhân, lệ phí trước bạ và ai nộp.',
    faq: [
      { q: 'Bán nhà đất phải đóng những khoản thuế nào?',
        a: 'Bên bán nộp thuế thu nhập cá nhân 2% giá chuyển nhượng. Bên mua nộp lệ phí trước bạ 0,5%. Ví dụ giá 3 tỷ: thuế 60 triệu, trước bạ 15 triệu đồng.' },
      { q: 'Bán căn nhà duy nhất có được miễn thuế không?',
        a: 'Được, nếu bạn chỉ có một nhà ở hoặc thửa đất ở tại Việt Nam, đã sở hữu từ đủ 183 ngày và chuyển nhượng toàn bộ. Nhà ở hình thành trong tương lai không được miễn theo diện này.' },
    ],
  },
  // src: pensionCalculator (Luật BHXH 41/2024 Điều 66.1; BLLĐ Điều 169)
  pension: {
    lede: 'Với số năm đã đóng bảo hiểm xã hội và mức lương đóng bình quân, lương hưu mỗi tháng khoảng bao nhiêu và khi nào được nghỉ?',
    faq: [
      { q: 'Đóng bảo hiểm xã hội 20 năm thì hưởng lương hưu bao nhiêu phần trăm?',
        a: 'Nữ được 55%, nam được 45% mức bình quân tiền lương đóng bảo hiểm. Mỗi năm đóng thêm cộng 2%, tối đa 75%.' },
      { q: 'Tuổi nghỉ hưu của nam và nữ tăng đến mức nào?',
        a: 'Trong điều kiện lao động bình thường, tuổi nghỉ hưu tăng dần đến đủ 62 tuổi với nam vào năm 2028 và đủ 60 tuổi với nữ vào năm 2035.' },
    ],
  },
  // src: severanceCalculator (BLLĐ Điều 46; Luật 109/2025 Điều 3.2.c; NĐ 253/2026 Điều 8.3.h; NĐ 145/2020 Điều 8)
  severance: {
    lede: 'Nghỉ việc nhận trợ cấp, BHXH một lần hay tiền hỗ trợ nghỉ sớm: khoản nào chịu thuế? Ước tính luôn mức trợ cấp theo luật lao động.',
    faq: [
      { q: 'Trợ cấp thôi việc có bị tính thuế thu nhập cá nhân không?',
        a: 'Không, kể cả phần công ty trả cao hơn mức luật định nếu có ghi trong quy chế, hợp đồng lao động hoặc thỏa ước. Trợ cấp mất việc làm và BHXH một lần cũng không chịu thuế.' },
      { q: 'Trợ cấp thôi việc được tính như thế nào?',
        a: 'Mỗi năm làm việc được nửa tháng lương bình quân 6 tháng liền kề. Thời gian đã đóng bảo hiểm thất nghiệp hoặc đã được trả trợ cấp thì trừ ra.' },
    ],
  },
  // src: monthlyPlannerCalculator header (Luật 109/2025 Điều 8, 9)
  'monthly-planner': {
    lede: 'Lên trước 12 tháng lương, thưởng, tăng ca, phụ cấp để thấy tháng nào bị khấu trừ nhiều và cuối năm được hoàn bao nhiêu.',
    faq: [
      { q: 'Thưởng dồn vào một tháng có làm thuế cả năm cao hơn không?',
        a: 'Không. Thuế tiền lương chốt theo tổng thu nhập năm. Dồn vào một tháng chỉ làm số tạm khấu trừ tháng đó cao hơn, phần dư được hoàn hoặc bù trừ khi quyết toán.' },
      { q: 'Vì sao lương tháng thay đổi thất thường hay được hoàn thuế?',
        a: 'Vì mỗi tháng công ty khấu trừ theo biểu tháng, còn quyết toán tính trên bình quân cả năm. Tháng lương thấp không dùng hết giảm trừ được bù cho tháng lương cao.' },
    ],
  },
  // src: calculatePMT(2 tỷ, 10%/năm, 240) = 19.300.433; mortgageCalculator calculateFees
  'mua-nha': {
    lede: 'Nhập giá nhà, tiền trả trước, lãi suất ưu đãi và thả nổi để xem tiền trả hằng tháng, chi phí ban đầu và mức thu nhập có gánh nổi.',
    faq: [
      { q: 'Vay mua nhà 2 tỷ trong 20 năm mỗi tháng trả bao nhiêu?',
        a: 'Khoảng 19,3 triệu đồng nếu lãi suất giữ 10% một năm suốt kỳ hạn và trả đều gốc lẫn lãi. Lãi thả nổi thay đổi thì số này thay đổi theo.' },
      { q: 'Mua nhà ngoài tiền trả trước còn tốn những phí gì?',
        a: 'Lệ phí trước bạ 0,5%, phí công chứng, phí thẩm định khi vay. Mua từ chủ đầu tư còn có phí bảo trì 2% và thuế GTGT, nếu giá chào chưa gồm.' },
    ],
  },
  // src: vatCalculator (Luật GTGT Điều 9.2, 12.2.b; NĐ 174/2025)
  vat: {
    lede: 'Tính thuế GTGT theo phương pháp khấu trừ hoặc trực tiếp, kèm mức giảm 8% đến hết 31/12/2026 và mức 10% từ ngày 01/01/2027.',
    faq: [
      { q: 'Những hàng hóa nào chịu thuế GTGT 5%?',
        a: 'Một số nhóm thiết yếu, như nước sạch sinh hoạt, thuốc chữa bệnh, thiết bị y tế, đồ dùng giảng dạy, đồ chơi trẻ em, sách, phân bón, nông sản chưa chế biến ở khâu thương mại.' },
      { q: 'Tỷ lệ thuế GTGT trực tiếp trên doanh thu là bao nhiêu?',
        a: 'Phân phối hàng hóa 1%; dịch vụ, xây dựng không bao thầu vật liệu 5%; sản xuất, vận tải 3%; hoạt động khác 2%. Đến hết 2026, ngành được giảm chỉ tính 80% các mức này.' },
    ],
  },
  // src: corporateTaxCalculator (NĐ 141/2026; Luật 67/2025; NĐ 398/2026); spec-2027 C
  'corporate-tax': {
    lede: 'Nhập doanh thu, chi phí và doanh thu kỳ trước để xác định thuế suất TNDN, diện miễn, mức giảm 30% và số thuế phải nộp.',
    faq: [
      { q: 'Công ty doanh thu dưới 1 tỷ có phải nộp thuế thu nhập doanh nghiệp không?',
        a: 'Được miễn từ kỳ 2026 nếu doanh thu kỳ trước liền kề không quá 1 tỷ đồng; doanh nghiệp mới xét doanh thu trong năm. Công ty con, công ty liên kết có điều kiện riêng.' },
      { q: 'Khi nào doanh nghiệp được hưởng thuế suất 15% hoặc 17%?',
        a: 'Doanh thu kỳ trước đến 3 tỷ đồng: 15%. Trên 3 đến 50 tỷ: 17%. Còn lại 20%. Công ty con hoặc liên kết với doanh nghiệp không đủ điều kiện thì áp dụng 20%.' },
    ],
  },
  // src: exciseTaxCalculator EXCISE_ITEMS; spec-2027 D; NQ 45/2026/NQ-CP
  'excise-tax': {
    lede: 'Rượu, bia, thuốc lá, nước ngọt, ô tô, xăng: nhập giá chưa thuế để xem thuế tiêu thụ đặc biệt, GTGT và lộ trình tăng từng năm.',
    faq: [
      { q: 'Thuế tiêu thụ đặc biệt của bia là bao nhiêu phần trăm?',
        a: '65% trong năm 2026, 70% từ ngày 01/01/2027, sau đó mỗi năm tăng 5 điểm đến 90% vào năm 2031. Rượu từ 20 độ trở lên cùng lộ trình này.' },
      { q: 'Một bao thuốc lá chịu thuế tiêu thụ đặc biệt thế nào?',
        a: '75% giá tính thuế, cộng mức cố định mỗi bao 20 điếu: 2.000 đồng trong năm 2027, tăng thêm 2.000 đồng mỗi năm đến 10.000 đồng từ năm 2031.' },
      { q: 'Xăng có còn chịu thuế tiêu thụ đặc biệt không?',
        a: 'Từ ngày 01/11/2026 đến hết 31/3/2027 là 0% (Nghị quyết 45/2026/NQ-CP). Từ ngày 01/4/2027 theo luật: xăng khoáng 10%, E5 8%, E10 7%.' },
    ],
  },
  // src: registrationFeeCalculator (NĐ 10/2022, NĐ 175/2025, NĐ 51/2025, NĐ 202/2026)
  'registration-fee': {
    lede: 'Sang tên nhà đất, mua ô tô, xe máy, tàu thuyền: chọn loại tài sản và giá trị để tính lệ phí trước bạ lần đầu hoặc từ lần hai.',
    faq: [
      { q: 'Lệ phí trước bạ ô tô 5 chỗ là bao nhiêu?',
        a: 'Lần đầu từ 10% đến 15% giá tính lệ phí trước bạ, do HĐND tỉnh quyết định. Từ lần thứ hai là 2% trên toàn quốc.' },
      { q: 'Mua ô tô điện có phải nộp lệ phí trước bạ không?',
        a: 'Ô tô điện chạy pin đăng ký lần đầu được mức 0% đến hết ngày 31/12/2030. Sang tên từ lần thứ hai vẫn nộp 2%.' },
    ],
  },
  // src: landTaxCalculator (VBHN 190/VBHN-VPQH); spec-2027 F
  'land-tax': {
    lede: 'Thuế đất hằng năm của nhà ở, căn hộ chung cư, đất kinh doanh: nhập diện tích, giá đất theo bảng giá và hạn mức của địa phương.',
    faq: [
      { q: 'Thuế đất ở hằng năm tính theo công thức nào?',
        a: 'Diện tích nhân giá đất theo bảng giá nhân thuế suất: 0,03% trong hạn mức, 0,07% phần vượt không quá 3 lần hạn mức, 0,15% phần vượt nhiều hơn.' },
      { q: 'Tiền thuế đất quá ít thì có được miễn không?',
        a: 'Có. Hộ gia đình, cá nhân có tổng số thuế phải nộp cả năm từ 50.000 đồng trở xuống được miễn.' },
    ],
  },
  // src: importTaxCalculator (SMALL_PARCEL_VALUE, SMALL_PARCEL_DUTY; NĐ 417/2026 Điều 12; QĐ 01/2025/QĐ-TTg)
  'import-tax': {
    lede: 'Hàng nhập khẩu và đồ đặt mua từ nước ngoài: nhập trị giá, thuế suất để ra thuế nhập khẩu, tiêu thụ đặc biệt, GTGT và giá về tay.',
    faq: [
      { q: 'Mua hàng nước ngoài qua sàn dưới 1 triệu đồng có phải đóng thuế không?',
        a: 'Thuế GTGT vẫn phải nộp. Thuế nhập khẩu: đến hết 28/02/2027 được miễn khi trị giá đến 1 triệu đồng hoặc thuế đến 100.000 đồng; từ 01/3/2027 đơn đến 1 triệu được miễn nếu tổng được miễn trong năm không quá 48 triệu.' },
      { q: 'Các loại thuế khi nhập khẩu được tính chồng lên nhau thế nào?',
        a: 'Thuế nhập khẩu tính trên trị giá hải quan. Thuế tiêu thụ đặc biệt tính trên trị giá cộng thuế nhập khẩu. Thuế GTGT tính trên tổng trị giá và các thuế trước đó.' },
    ],
  },
  // src: environmentTaxCalculator ENVIRONMENT_ITEMS (E10 90% x 4.000; diesel 2.000; túi ni lông 50.000); NQ 579/2018; law-delta B2
  'environment-tax': {
    lede: 'Tra mức thuế bảo vệ môi trường và tính tiền thuế theo số lượng xăng, dầu, than, túi ni lông, hóa chất, theo mức thu của từng giai đoạn.',
    faq: [
      { q: 'Một lít xăng E10 chịu bao nhiêu thuế bảo vệ môi trường?',
        a: 'Mức giảm tạm thời đến hết 31/12/2026 là 0 đồng. Từ ngày 01/01/2027 là 3.600 đồng một lít theo biểu thuế, nếu không có nghị quyết kéo dài mức giảm.' },
      { q: 'Dầu diesel từ năm 2027 chịu thuế môi trường bao nhiêu một lít?',
        a: '2.000 đồng một lít theo Nghị quyết 579/2018 từ ngày 01/01/2027, khi không có nghị quyết kéo dài mức 0 đồng.' },
      { q: 'Túi ni lông bị đánh thuế bảo vệ môi trường bao nhiêu?',
        a: '50.000 đồng một kg, giữ nguyên trong cả năm 2026 và từ năm 2027.' },
    ],
  },
  // src: spec 2.8 sample; lawChanges.ts; spec-2027 A, I
  'tax-changes': {
    lede: 'Từng sắc thuế, từng mốc hiệu lực: mức của năm 2026, mức từ 2027 và ai bị ảnh hưởng. Có hình trước và sau cho các khoản chạm vào chi tiêu hằng ngày.',
    faq: [
      { q: 'Từ 01/01/2027 thuế lương có đổi không?',
        a: 'Biểu thuế 5 bậc và giảm trừ 15,5 triệu đồng giữ nguyên. Chỉ trần đóng bảo hiểm thất nghiệp đổi theo lương tối thiểu vùng mới: vùng I từ 106,2 lên 114 triệu đồng.' },
      { q: 'Thuế GTGT 8% hết khi nào?',
        a: 'Mức 8% áp dụng đến hết 31/12/2026. Từ 01/01/2027 các mặt hàng thuộc diện giảm trở lại 10%.' },
      { q: 'Thuế môi trường với xăng năm 2027 là bao nhiêu?',
        a: 'Theo luật là 4.000 đồng một lít từ 01/01/2027 (Nghị quyết 579/2018), khi không có nghị quyết kéo dài mức giảm. Bộ Tài chính đã đề nghị giữ 0 đồng đến hết 31/3/2027.' },
    ],
  },
  // src: calculateCompanyOffer (30tr + 1 bonus month: 26.215.000 / 341.580.000; 32tr + 0: 27.826.000 / 333.912.000)
  'salary-compare': {
    lede: 'Đặt các lời mời làm việc cạnh nhau: lương, tháng thưởng, phụ cấp, vùng. Xem bên nào thực nhận hơn mỗi tháng và cả năm.',
    faq: [
      { q: 'So sánh hai offer nên nhìn lương tháng hay thu nhập cả năm?',
        a: 'Nên xem cả hai. Lương tháng quyết định tiền chi tiêu đều đặn; số cả năm cộng thêm tháng 13, thưởng và phụ cấp, nên bên lương tháng thấp hơn vẫn có thể trả nhiều hơn.' },
      { q: 'Offer 32 triệu không thưởng có hơn offer 30 triệu kèm tháng 13 không?',
        a: 'Mỗi tháng nhiều hơn 1.611.000 đồng, nhưng cả năm ít hơn 7.668.000 đồng: 333.912.000 so với 341.580.000. Tính cho vùng I, không người phụ thuộc, đóng đủ bảo hiểm.' },
      { q: 'Công ty đóng bảo hiểm trên lương thấp hơn thì có lợi không?',
        a: 'Thực nhận hằng tháng tăng, nhưng các chế độ tính theo mức đóng như lương hưu, thai sản, trợ cấp thất nghiệp sẽ thấp đi. Nên hỏi rõ mức đóng trước khi so.' },
    ],
  },
  // src: calculateOldTax 2025 = 19.530.000, calculateNewTax 2026 = 7.620.000 (30tr, 0 dependents); yearlyTaxCalculator
  yearly: {
    lede: 'Đặt thuế lương 2025 cạnh 2026, hoặc 2026 cạnh 2027, rồi thử dời khoản thưởng sang năm khác để xem tổng thuế hai năm có giảm.',
    faq: [
      { q: 'Lương 30 triệu thì thuế năm 2026 giảm bao nhiêu so với 2025?',
        a: 'Không người phụ thuộc, đóng đủ bảo hiểm, không thưởng: thuế cả năm từ 19.530.000 đồng xuống 7.620.000 đồng, bớt 11.910.000 đồng.' },
      { q: 'Lùi nhận thưởng từ tháng 12 sang tháng 1 có giảm thuế không?',
        a: 'Chỉ giảm khi nhờ vậy phần thu nhập rơi xuống bậc thuế thấp hơn giữa hai năm. Biểu thuế và giảm trừ kỳ 2026, 2027 giống nhau; đổi tháng trong cùng một năm thì không khác.' },
    ],
  },
  // src: calculateFreelancerTax(360tr, 0): 11.400.000/year; employee calculateNewTax 30tr
  freelancer: {
    lede: 'Cùng một số tiền, nhận dạng thù lao tự do hay ký hợp đồng nhân viên thì còn lại nhiều hơn? Tính cả thuế, bảo hiểm và quyết toán.',
    faq: [
      { q: 'Thu nhập 30 triệu một tháng, làm freelance hay làm nhân viên lợi hơn?',
        a: 'Không người phụ thuộc: freelance chịu thuế 950.000 đồng, còn 29.050.000 đồng chưa trừ bảo hiểm tự mua. Nhân viên còn 26.215.000 đồng nhưng được đóng bảo hiểm xã hội, y tế, thất nghiệp.' },
      { q: 'Freelancer đã bị khấu trừ 10% có cần quyết toán không?',
        a: 'Số 10% chỉ là tạm khấu trừ. Quyết toán tính lại theo biểu lũy tiến sau giảm trừ gia cảnh, thu nhập thấp thường được hoàn, thu nhập cao phải nộp thêm.' },
    ],
  },
  // src: businessFormComparisonCalculator (NĐ 141/2026 threshold; NĐ 253/2026 Điều 8.2.c)
  'business-form': {
    lede: 'Một mức thu nhập năm, ba cách làm: nhân viên, freelancer, hộ kinh doanh. Xem thuế, bảo hiểm và tiền còn lại của mỗi cách.',
    faq: [
      { q: 'Doanh thu dưới 1 tỷ một năm, mở hộ kinh doanh có phải đóng thuế không?',
        a: 'Không phải nộp thuế thu nhập cá nhân và thuế GTGT, nhưng vẫn phải thông báo doanh thu. Đổi lại, không có công ty nào đóng bảo hiểm cho bạn như khi làm nhân viên.' },
      { q: 'Nhận tiền dịch vụ mà không đăng ký kinh doanh thì tính thuế kiểu gì?',
        a: 'Được coi là tiền công: bị tạm khấu trừ 10% mỗi khoản từ 5 triệu đồng, cuối năm quyết toán theo biểu lũy tiến và không được trừ chi phí.' },
    ],
  },
  // src: getFullEmployerCostResult 30tr (36.450.000 / 36.390.000; with union fee 37.050.000 / 36.990.000); NĐ 424/2026
  'employer-cost': {
    lede: 'Ngoài lương gộp, công ty còn đóng bảo hiểm và kinh phí công đoàn. Nhập lương để biết tổng chi cho một người mỗi tháng và cả năm.',
    faq: [
      { q: 'Thuê nhân viên lương 30 triệu thì công ty tốn bao nhiêu một tháng?',
        a: 'Đến hết 31/01/2027: 36.450.000 đồng gồm lương và bảo hiểm phần công ty; thêm kinh phí công đoàn 2% là 37.050.000. Từ 01/02 đến hết 31/12/2027: 36.390.000 và 36.990.000.' },
      { q: 'Công ty đóng bảo hiểm cho người lao động bao nhiêu phần trăm?',
        a: '21,5% lương đóng bảo hiểm, cộng 2% kinh phí công đoàn. Từ 01/02 đến hết 31/12/2027, phần bảo hiểm còn 21,3% do quỹ tai nạn lao động giảm.' },
    ],
  },
  // src: coupleTaxOptimizer (Luật 109/2025 Điều 9, 10); taxCalculator NEW_DEDUCTIONS
  'couple-optimizer': {
    lede: 'Nhập thu nhập của hai vợ chồng và số người phụ thuộc, trang thử mọi cách chia để tìm cách đăng ký cho tổng thuế thấp nhất.',
    faq: [
      { q: 'Con nên đăng ký giảm trừ cho bố hay cho mẹ?',
        a: 'Thường là người đang chịu bậc thuế cao hơn, vì cùng 6,2 triệu đồng giảm trừ sẽ bớt được nhiều thuế hơn. Nếu thu nhập người đó quá gần ngưỡng, hãy tính thử cả hai.' },
      { q: 'Hai vợ chồng có được cùng giảm trừ một người con không?',
        a: 'Không. Mỗi người phụ thuộc chỉ được tính giảm trừ cho một người nộp thuế trong cùng thời gian.' },
    ],
  },
  // src: spec-2027 A (NĐ 399/2026); taxCalculator MAX_UNEMPLOYMENT_INSURANCE_SALARY_2027
  'region-compare': {
    lede: 'Cùng một mức lương ở bốn vùng: xem lương tối thiểu, trần bảo hiểm thất nghiệp và thực nhận của 2026 so với từ ngày 01/01/2027.',
    faq: [
      { q: 'Lương tối thiểu vùng năm 2027 là bao nhiêu?',
        a: 'Từ 01/01/2027: vùng I 5.700.000 đồng, vùng II 5.080.000 đồng, vùng III 4.450.000 đồng, vùng IV 4.040.000 đồng một tháng (Nghị định 399/2026/NĐ-CP).' },
      { q: 'Cùng lương gross, làm ở vùng khác nhau thì thực nhận có khác không?',
        a: 'Với đa số mức lương là không. Chỉ khác khi lương đóng bảo hiểm vượt 20 lần lương tối thiểu vùng, vì trần bảo hiểm thất nghiệp mỗi vùng một mức.' },
    ],
  },
  // src: taxCalculator INSURANCE_RATES, caps; getInsuranceDetailed(100tr, zone I) = 5.807.000; spec-2027 A
  insurance: {
    lede: 'Tách riêng số BHXH, BHYT, BHTN bị trừ từ lương của bạn và cho thấy khi nào mức lương đã chạm trần đóng bảo hiểm.',
    faq: [
      { q: 'Người lao động đóng bảo hiểm bao nhiêu phần trăm lương?',
        a: '10,5%, gồm bảo hiểm xã hội 8%, bảo hiểm y tế 1,5% và bảo hiểm thất nghiệp 1%.' },
      { q: 'Lương 100 triệu thì đóng bảo hiểm bao nhiêu?',
        a: '5.807.000 đồng mỗi tháng ở vùng I, từ ngày 01/7/2026: BHXH và BHYT chỉ tính đến trần 50,6 triệu đồng, BHTN tính trên đủ 100 triệu vì chưa chạm trần vùng.' },
    ],
  },
  // src: OtherIncomeInput fields; calculateOtherIncomeTax, OTHER_INCOME_TAX_RATES
  'other-income': {
    lede: 'Ngoài lương còn tiền dịch vụ, cho thuê, cổ tức, bán chứng khoán, trúng thưởng? Nhập từng khoản để biết thuế và số còn lại.',
    faq: [
      { q: 'Nhận thù lao cộng tác viên 8 triệu thì bị trừ bao nhiêu thuế?',
        a: '800.000 đồng, tức 10% tạm khấu trừ vì khoản chi từ 5 triệu đồng trở lên. Khi quyết toán, số này được trừ vào thuế cả năm.' },
      { q: 'Cổ tức và lãi cho vay chịu thuế bao nhiêu phần trăm?',
        a: '5% trên số tiền nhận được. Lãi tiền gửi ngân hàng và lãi trái phiếu Chính phủ được miễn thuế.' },
    ],
  },
  // src: taxCalculator NEW_TAX_BRACKETS
  table: {
    lede: 'Năm bậc thuế suất từ 5% đến 35% kèm mức giảm trừ gia cảnh, áp dụng cho thu nhập từ tiền lương, tiền công của cá nhân cư trú.',
    faq: [
      { q: 'Biểu thuế thu nhập cá nhân 5 bậc gồm những mức nào?',
        a: 'Thu nhập tính thuế mỗi tháng: đến 10 triệu 5%, trên 10 đến 30 triệu 10%, trên 30 đến 60 triệu 20%, trên 60 đến 100 triệu 30%, trên 100 triệu 35%.' },
      { q: 'Thu nhập tính thuế 40 triệu một tháng thì nộp bao nhiêu?',
        a: '4.500.000 đồng, tính nhanh bằng 40 triệu nhân 20% rồi trừ 3,5 triệu đồng.' },
    ],
  },
  // src: taxLawHistory TAX_LAW_MILESTONES, DEDUCTION_COMPARISON
  'tax-history': {
    lede: 'Dòng thời gian thuế thu nhập cá nhân từ Luật 2007: biểu thuế, giảm trừ gia cảnh, bảo hiểm đã đổi vào những ngày nào.',
    faq: [
      { q: 'Mức giảm trừ gia cảnh đã tăng qua những lần nào?',
        a: 'Bản thân: 4 triệu đồng từ 2009, 9 triệu từ tháng 7/2013, 11 triệu từ 2020 và 15,5 triệu từ 2026. Người phụ thuộc tương ứng 1,6; 3,6; 4,4 và 6,2 triệu.' },
      { q: 'Luật thuế thu nhập cá nhân đầu tiên có hiệu lực khi nào?',
        a: 'Luật số 04/2007/QH12 được thông qua năm 2007 và có hiệu lực từ ngày 01/01/2009.' },
    ],
  },
  // src: taxDeadlines (NĐ 252/2026 Điều 10); law-delta A.5 (deadline table), B3 (NĐ 253/2026 Điều 48.2.a)
  'tax-calendar': {
    lede: 'Xem theo tháng các hạn khai thuế, nộp thuế, quyết toán và đăng ký người phụ thuộc, đã dời ngày khi rơi vào ngày nghỉ.',
    faq: [
      { q: 'Đăng ký người phụ thuộc chậm nhất khi nào để được giảm trừ cho năm đó?',
        a: 'Trước ngày 31/12 của năm tính thuế, kèm hồ sơ chứng minh. Nên nộp xong chậm nhất ngày 30/12 của năm đó.' },
      { q: 'Tờ khai thuế quý 4/2026 hạn đến ngày nào?',
        a: 'Ngày 01/02/2027. Hạn thường là 31/01 nhưng ngày này năm 2027 rơi vào Chủ nhật nên dời sang ngày làm việc kế tiếp.' },
    ],
  },
  // src: SalarySlip; taxCalculator MEAL_ALLOWANCE_LIMIT_2026
  'salary-slip': {
    lede: 'Điền tên công ty, nhân viên, lương và phụ cấp để lập phiếu lương có sẵn các dòng bảo hiểm, thuế, thực lĩnh rồi in hoặc lưu.',
    faq: [
      { q: 'Phiếu lương tính số thực lĩnh như thế nào?',
        a: 'Lấy lương và các phụ cấp, trừ 10,5% bảo hiểm trên mức lương đóng và thuế thu nhập cá nhân tạm khấu trừ, trừ thêm các khoản khấu trừ khác nếu có.' },
      { q: 'Tiền ăn trưa ghi trên phiếu lương được miễn thuế bao nhiêu?',
        a: 'Tiền ăn giữa ca trả bằng tiền được miễn tối đa 1,2 triệu đồng một tháng từ ngày 01/7/2026. Phần vượt chịu thuế.' },
    ],
  },
  // src: taxDocumentGenerator header (TT 89/2026/TT-BTC)
  'tax-document': {
    lede: 'Từ số liệu lương đã nhập, lập báo cáo thu nhập cả năm hoặc bản nháp tờ khai quý, quyết toán để in, lưu và đối chiếu.',
    faq: [
      { q: 'Mẫu tờ khai quyết toán thuế thu nhập cá nhân của cá nhân là mẫu nào?',
        a: 'Mẫu 02/QTT-TNCN theo Thông tư 89/2026/TT-BTC. Cá nhân tự khai theo quý dùng mẫu 02/KK-TNCN.' },
      { q: 'Báo cáo tạo ở đây có nộp thẳng cho cơ quan thuế được không?',
        a: 'Không. Đây là bản tham khảo rút gọn, số quý và năm được ước tính từ thu nhập một tháng. Khai chính thức bằng phần mềm HTKK hoặc cổng thuế điện tử.' },
    ],
  },
  // src: taxExemptionChecker (Luật 109/2025 Điều 4: K6, K7)
  'exemption-checker': {
    lede: 'Tìm khoản tiền bạn nhận trong danh sách miễn thuế, đối chiếu từng điều kiện và hồ sơ cần chuẩn bị trước khi kê khai.',
    faq: [
      { q: 'Lãi tiền gửi ngân hàng có phải đóng thuế thu nhập cá nhân không?',
        a: 'Không. Lãi tiền gửi tại tổ chức tín dụng, lãi trái phiếu Chính phủ và trái phiếu chính quyền địa phương của cá nhân được miễn thuế.' },
      { q: 'Tiền kiều hối người thân gửi về có chịu thuế không?',
        a: 'Không. Thu nhập từ kiều hối thuộc diện được miễn thuế thu nhập cá nhân theo Điều 4 Luật Thuế thu nhập cá nhân 109/2025/QH15.' },
    ],
  },
  // src: latePaymentCalculator (Luật QLT 108/2025 Điều 16; NĐ 125/2020)
  'late-payment': {
    lede: 'Nộp thuế trễ hạn mất thêm bao nhiêu? Nhập số thuế, hạn nộp và ngày dự định nộp để tính tiền chậm nộp theo từng ngày.',
    faq: [
      { q: 'Chậm nộp 10 triệu tiền thuế 30 ngày thì mất thêm bao nhiêu?',
        a: '90.000 đồng: 10 triệu nhân 0,03% nhân 30 ngày. Số ngày tính từ ngày liền sau hạn nộp đến ngày liền trước ngày nộp tiền.' },
      { q: 'Chậm nộp tiền thuế có bị phạt hành chính không?',
        a: 'Chậm nộp tiền thuế chỉ phải trả tiền chậm nộp 0,03% mỗi ngày. Nộp hồ sơ khai thuế trễ hạn mới bị phạt tiền theo Nghị định 125/2020/NĐ-CP và các văn bản sửa đổi.' },
    ],
  },
  // src: taxDeadlines (NĐ 252/2026 Điều 3.7, 10)
  'tax-deadline': {
    lede: 'Tạo danh sách hạn thuế của riêng bạn, gắn số tiền dự kiến, đánh dấu đã nộp và theo dõi khoản nào gần đến hạn hoặc quá hạn.',
    faq: [
      { q: 'Hạn nộp tờ khai thuế theo tháng và theo quý là ngày nào?',
        a: 'Khai tháng: ngày 20 của tháng tiếp theo. Khai quý: ngày cuối cùng của tháng đầu quý tiếp theo. Hạn nộp thuế trùng với hạn nộp tờ khai.' },
      { q: 'Hạn nộp thuế rơi vào Chủ nhật hoặc ngày lễ thì sao?',
        a: 'Hạn được tính là ngày làm việc liền kề sau ngày nghỉ (Nghị định 252/2026/NĐ-CP Điều 3.7).' },
    ],
  },
  // src: taxTreatyData (US signed 07/7/2015, pending); TT 89/2026/TT-BTC Điều 76
  'tax-treaty': {
    lede: 'Chọn quốc gia để xem hiệp định với Việt Nam: thuế suất trần cho cổ tức, lãi, bản quyền và quy tắc 183 ngày.',
    faq: [
      { q: 'Việt Nam và Mỹ đã có hiệp định tránh đánh thuế hai lần chưa?',
        a: 'Hai bên đã ký ngày 07/7/2015 nhưng hiệp định chưa có hiệu lực, nên chưa được dùng để miễn, giảm thuế.' },
      { q: 'Muốn được miễn, giảm thuế theo hiệp định phải nộp giấy tờ gì?',
        a: 'Hồ sơ theo Thông tư 89/2026/TT-BTC Điều 76, gồm mẫu 01/HTQT, nộp cùng hồ sơ khai thuế lần đầu.' },
    ],
  },
  // src: NĐ 253/2026/NĐ-CP Điều 51; NĐ 252/2026/NĐ-CP Điều 10.5, 32.2.a
  'settlement-check': {
    lede: 'Trả lời vài câu về nơi làm việc và thu nhập trong năm để biết bạn phải tự quyết toán, được ủy quyền cho công ty hay không phải làm, kèm hạn nộp.',
    faq: [
      { q: 'Đổi việc giữa năm thì có được ủy quyền quyết toán thuế không?',
        a: 'Không, nếu cả hai nơi đều ký hợp đồng lao động từ 3 tháng trở lên: bạn có hai nguồn lương nên phải tự quyết toán khi còn thiếu thuế hoặc muốn hoàn thuế. Ngoại lệ: chuyển nơi làm do công ty cũ sáp nhập, hợp nhất, chia, tách, đổi loại hình hoặc hai nơi cùng một hệ thống.' },
      { q: 'Thu nhập vãng lai đã khấu trừ 10% thì có phải quyết toán không?',
        a: 'Không bắt buộc với phần đó, nếu bình quân cả năm không quá 15 triệu đồng mỗi tháng và đã bị khấu trừ 10%. Phần lương ở công ty chính vẫn được ủy quyền. Muốn hoàn lại khoản 10% thì phải tự quyết toán, gộp mọi nguồn.' },
      { q: 'Nộp thừa thuế mà không quyết toán thì có sao không?',
        a: 'Không sao: người có số thuế phải nộp nhỏ hơn số đã nộp và không đề nghị hoàn hoặc bù trừ thì không phải quyết toán. Nhưng số nộp thừa chỉ được hoàn khi bạn nộp hồ sơ quyết toán.' },
    ],
  },
  // src: engine golden; NĐ 399/2026/NĐ-CP (lương tối thiểu vùng 2027)
  'payroll-batch': {
    lede: 'Dán cột lương gộp và số người phụ thuộc từ Excel để ra bảo hiểm, thuế, thực nhận và chi phí công ty của từng người. Danh sách không rời khỏi máy bạn.',
    faq: [
      { q: 'Bảng lương tháng 01/2027 khác tháng 12/2026 ở đâu?',
        a: 'Lương tối thiểu vùng tăng, vùng I từ 5.310.000 lên 5.700.000 đồng, nên trần đóng bảo hiểm thất nghiệp vùng I tăng từ 106,2 lên 114 triệu đồng. Biểu thuế, giảm trừ gia cảnh và tỷ lệ đóng 10,5% của người lao động giữ nguyên.' },
      { q: 'Danh sách lương dán vào trang có bị lưu hay gửi đi đâu không?',
        a: 'Không. Phép tính chạy ngay trong trình duyệt của bạn; danh sách không gửi lên máy chủ và mất khi đóng trang. Muốn giữ kết quả thì sao chép hoặc tải tệp CSV về máy.' },
    ],
  },
  // src: Luật Việc làm 74/2025/QH15 Điều 38, 39; NĐ 399/2026/NĐ-CP
  'unemployment-benefit': {
    lede: 'Nghỉ việc thì nhận trợ cấp thất nghiệp bao nhiêu, trong mấy tháng? Nhập lương đóng bảo hiểm bình quân 6 tháng cuối, số tháng đã đóng và vùng lương.',
    faq: [
      { q: 'Trợ cấp thất nghiệp tối đa năm 2027 là bao nhiêu một tháng?',
        a: 'Bằng 5 lần lương tối thiểu vùng của tháng cuối cùng đóng bảo hiểm thất nghiệp. Tháng cuối đóng từ 01/2027: vùng I 28,5 triệu, vùng II 25,4 triệu, vùng III 22,25 triệu, vùng IV 20,2 triệu đồng.' },
      { q: 'Đóng bảo hiểm thất nghiệp bao lâu thì được hưởng mấy tháng trợ cấp?',
        a: 'Đóng đủ 12 đến 36 tháng được 3 tháng trợ cấp. Sau đó cứ đủ thêm 12 tháng đóng được thêm 1 tháng, tối đa 12 tháng. Mỗi tháng nhận 60% lương đóng bảo hiểm thất nghiệp bình quân của 6 tháng cuối, không quá mức trần.' },
    ],
  },
};
