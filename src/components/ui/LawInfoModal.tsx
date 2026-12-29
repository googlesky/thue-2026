'use client'

import { useEffect, useRef } from 'react'
import { LAW_CHANGES } from '@/lib/lawChanges'

const CHANGES_2027 = LAW_CHANGES.find((g) => g.effective === '2027-01-01')!.items.filter((i) =>
  ['wage', 'insurance', 'business', 'vat'].includes(i.tax)
)

interface LawInfoModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function LawInfoModal({ isOpen, onClose }: LawInfoModalProps) {
  // Use ref to avoid including onClose in dependency array
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Handle Escape key press
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Prevent background scroll when modal is open
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        className="relative bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden animate-modal-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-line px-6 py-4 flex items-center justify-between z-10">
          <h2 id="modal-title" className="text-xl font-bold text-primary-700">
            Luật thuế, bảo hiểm: các mốc thay đổi
          </h2>
          <button
            onClick={onClose}
            className="text-primary-400 hover:text-primary-600 transition-colors p-2.5 rounded-lg hover:bg-primary-50"
            aria-label="Đóng"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-80px)] p-4 sm:p-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Key Changes Section */}
            <div className="card">
              <h3 className="text-lg font-bold text-primary-700 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Những thay đổi chính
              </h3>
              <ul className="space-y-3 text-sm text-primary-500">
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-rise mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Giảm từ 7 bậc xuống 5 bậc thuế</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-rise mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Nới rộng khoảng cách giữa các bậc thuế</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-rise mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Tăng giảm trừ bản thân: 11 triệu → 15,5 triệu/tháng</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-rise mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Tăng giảm trừ người phụ thuộc: 4,4 triệu → 6,2 triệu/tháng</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-rise mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Bậc thuế 35% áp dụng từ 100 triệu (thay vì 80 triệu)</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-rise mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Hưu trí tự nguyện, bảo hiểm nhân thọ được trừ tối đa 3 triệu/tháng; chi khám chữa bệnh tối đa 23 triệu/năm, học phí tối đa 24 triệu/năm (khi tự quyết toán)</span>
                </li>
              </ul>
            </div>

            {/* Timeline Section */}
            <div className="card">
              <h3 className="text-lg font-bold text-primary-700 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Thời điểm áp dụng
              </h3>
              <div className="space-y-4 text-sm text-primary-500">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-700 font-bold text-xs">1</span>
                  </div>
                  <div>
                    <p className="font-medium text-primary-700">Từ 01/01/2026</p>
                    <p>Biểu 5 bậc và giảm trừ 15,5 triệu/6,2 triệu áp dụng cho cả năm tính thuế 2026; phần đã khấu trừ theo mức cũ được điều chỉnh khi quyết toán</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-700 font-bold text-xs">2</span>
                  </div>
                  <div>
                    <p className="font-medium text-primary-700">Từ 01/07/2026</p>
                    <p>Luật 109/2025/QH15, NĐ 253/2026/NĐ-CP có hiệu lực: ngưỡng thuế từng lần 20 triệu, ăn giữa ca miễn tối đa 1,2 triệu/tháng, khấu trừ 10% vãng lai từ 5 triệu/lần. Vàng miếng 0,1%: chưa thu, chờ Chính phủ quy định.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-700 font-bold text-xs">3</span>
                  </div>
                  <div>
                    <p className="font-medium text-primary-700">Quyết toán năm 2026</p>
                    <p>Tổ chức trả thu nhập: hạn 31/3/2027. Cá nhân tự quyết toán: hạn 04/5/2027 (30/4 đến 03/5 là ngày nghỉ).</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card mt-6">
            <h3 className="text-lg font-bold text-primary-700 mb-4">Từ 01/01/2027</h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm text-primary-500">
              {CHANGES_2027.map((item) => (
                <li key={item.label}>
                  <p className="font-medium text-primary-700">{item.label}</p>
                  <p>{item.before} → {item.after}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
