/**
 * Lệ phí trước bạ
 *
 * Căn cứ pháp lý:
 * - Nghị định 10/2022/NĐ-CP, sửa đổi bởi Nghị định 175/2025/NĐ-CP
 * - Ô tô điện chạy pin lần đầu 0%: Nghị định 51/2025/NĐ-CP (đến 28/02/2027),
 *   Nghị định 202/2026/NĐ-CP (01/3/2027 – hết 31/12/2030)
 * - E-ID level 2 discount (15/8/2026 – 28/02/2027): Thông tư 117/2026/TT-BTC (note only)
 * - Miễn khi nhà, đất thừa kế, tặng cho trong gia đình: Nghị định 10/2022/NĐ-CP Điều 10.10
 */

// ===== TYPES, DỮ LIỆU =====

export type RegistrationAsset =
  | 'house-land'
  | 'car-9-seats'
  | 'ev-9-seats'
  | 'ev-other'
  | 'pickup-cabin'
  | 'car-other'
  | 'motorbike'
  | 'vessel'
  | 'yacht'
  | 'aircraft'
  | 'gun';

export const REGISTRATION_ASSET_LABELS: Record<RegistrationAsset, string> = {
  'house-land': 'Nhà, đất',
  'car-9-seats': 'Ô tô đến 9 chỗ, pick-up chở người',
  'ev-9-seats': 'Ô tô điện chạy pin đến 9 chỗ',
  'ev-other': 'Ô tô điện chạy pin loại khác',
  'pickup-cabin': 'Pick-up cabin kép, VAN',
  'car-other': 'Ô tô khác (tải, khách...)',
  motorbike: 'Xe máy',
  vessel: 'Tàu thuyền',
  yacht: 'Du thuyền',
  aircraft: 'Tàu bay',
  gun: 'Súng săn, súng thể thao',
};

export const CAR_RATE_RANGE = { min: 0.1, max: 0.15 } as const; // HĐND cấp tỉnh quyết định
export const REGISTRATION_FEE_CAP = 500_000_000; // một tài sản, một lần
export const EV_FREE_END_EXCLUSIVE = new Date(2031, 0, 1);

// Conditional e-ID discount (TT 117/2026/TT-BTC): shown as a note only, never applied to the fee
const EID_DISCOUNT_START = new Date(2026, 7, 15);
const EID_DISCOUNT_END_EXCLUSIVE = new Date(2027, 2, 1);
const EID_DISCOUNT_NOTE =
  'Đến hết 28/02/2027, người có định danh điện tử mức 2 khai và nộp lệ phí trước bạ bằng phương thức điện tử được giảm 10% (nhà, đất nhận chuyển nhượng), 50% (ô tô đến 9 chỗ từ lần 2), 100% (xe máy từ lần 2); mỗi loại một lần trong năm, tối đa 12.650.000 đ (TT 117/2026/TT-BTC).';

const UNCAPPED: RegistrationAsset[] = ['car-9-seats', 'ev-9-seats', 'yacht', 'aircraft'];

export interface RegistrationFeeInput {
  asset: RegistrationAsset;
  value: number;
  firstTime: boolean;
  carRate?: number; // mức của địa phương cho ô tô đến 9 chỗ
  familyTransfer?: boolean; // thừa kế, tặng cho trong gia đình (chỉ nhà, đất)
  date: Date;
}

export interface RegistrationFeeResult {
  rate: number;
  fee: number;
  uncappedFee: number;
  capped: boolean;
  exempt: boolean;
  note: string;
}

// ===== HÀM =====

export function calculateRegistrationFee({
  asset,
  value,
  firstTime,
  carRate = CAR_RATE_RANGE.min,
  familyTransfer = false,
  date,
}: RegistrationFeeInput): RegistrationFeeResult {
  const provincial = Number.isFinite(carRate)
    ? Math.min(Math.max(carRate, CAR_RATE_RANGE.min), CAR_RATE_RANGE.max)
    : CAR_RATE_RANGE.min;
  const isEv = asset === 'ev-9-seats' || asset === 'ev-other';
  const isCar = isEv || asset === 'car-9-seats' || asset === 'pickup-cabin' || asset === 'car-other';

  let rate: number;
  let exempt = false;
  let note = '';

  if (asset === 'house-land') {
    rate = 0.005;
    if (familyTransfer) {
      exempt = true;
      note = 'Miễn: nhà, đất thừa kế, tặng cho giữa vợ chồng, cha mẹ – con, ông bà – cháu, anh chị em ruột.';
    }
  } else if (isCar && !firstTime) {
    rate = 0.02;
    note = 'Ô tô nộp lần thứ 2 trở đi: 2% trên toàn quốc.';
  } else if (isEv) {
    if (date < EV_FREE_END_EXCLUSIVE) {
      rate = 0;
      exempt = true;
      note = 'Ô tô điện chạy pin lần đầu: 0% đến hết 31/12/2030.';
    } else {
      rate = asset === 'ev-9-seats' ? provincial : 0.02;
      note = 'Từ 01/01/2031 áp dụng mức chung nếu không có quy định gia hạn.';
    }
  } else if (asset === 'car-9-seats') {
    rate = provincial;
    note = 'Mức lần đầu từ 10% đến 15% theo quyết định của HĐND cấp tỉnh.';
  } else if (asset === 'pickup-cabin') {
    rate = provincial * 0.6;
    note = 'Lần đầu bằng 60% mức của ô tô đến 9 chỗ.';
  } else if (asset === 'motorbike') {
    rate = firstTime ? 0.02 : 0.01;
  } else if (asset === 'car-other' || asset === 'gun') {
    rate = 0.02;
  } else {
    rate = 0.01; // tàu thuyền, du thuyền, tàu bay
  }

  const discountable = asset === 'house-land'
    ? !familyTransfer
    : !firstTime && (asset === 'car-9-seats' || asset === 'ev-9-seats' || asset === 'motorbike');
  if (discountable && date >= EID_DISCOUNT_START && date < EID_DISCOUNT_END_EXCLUSIVE) {
    note = note ? `${note} ${EID_DISCOUNT_NOTE}` : EID_DISCOUNT_NOTE;
  }

  const amount = Number.isFinite(value) && value > 0 ? value : 0;
  const uncappedFee = familyTransfer && asset === 'house-land' ? 0 : Math.round(amount * rate);
  const capped = !UNCAPPED.includes(asset) && uncappedFee > REGISTRATION_FEE_CAP;

  return {
    rate,
    fee: capped ? REGISTRATION_FEE_CAP : uncappedFee,
    uncappedFee,
    capped,
    exempt,
    note,
  };
}
