'use client';

import { useState, useEffect, useRef } from 'react';
import { onServiceWorkerUpdate, skipWaiting } from '@/lib/pwaUtils';

/**
 * PWAUpdatePrompt Component
 * Hiển thị thông báo khi có phiên bản mới
 */
export function PWAUpdatePrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  // Bản đã bấm "Để sau": không nhắc lại cho đúng bản đó, chỉ nhắc khi có bản mới hơn
  const dismissedWorkerRef = useRef<ServiceWorker | null>(null);

  useEffect(() => {
    const unsubscribe = onServiceWorkerUpdate((reg) => {
      if (reg.waiting && reg.waiting === dismissedWorkerRef.current) return;
      setRegistration(reg);
      setShowPrompt(true);
    });

    return unsubscribe;
  }, []);

  const handleUpdate = () => {
    if (!registration) return;

    setIsUpdating(true);
    skipWaiting(registration);

    // Trang tự tải lại khi SW mới nắm quyền (controllerchange); dự phòng tải lại sau 3 giây
    setTimeout(() => {
      window.location.reload();
    }, 3000);
  };

  const handleDismiss = () => {
    dismissedWorkerRef.current = registration?.waiting ?? null;
    setShowPrompt(false);
  };

  if (!showPrompt) {
    return null;
  }

  return (
    <div
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-[9998] p-4 rounded-lg shadow-xl bg-white border border-line"
      role="alertdialog"
      aria-labelledby="pwa-update-title"
      aria-describedby="pwa-update-desc"
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
          <svg
            className="w-6 h-6 text-primary-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </div>

        {/* Content */}
        <div className="flex-1">
          <h3
            id="pwa-update-title"
            className="font-semibold text-primary-700"
          >
            Có phiên bản mới
          </h3>
          <p
            id="pwa-update-desc"
            className="mt-1 text-sm text-primary-500"
          >
            Một phiên bản mới của ứng dụng đã sẵn sàng. Cập nhật ngay để có trải nghiệm tốt nhất.
          </p>

          {/* Actions */}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleUpdate}
              disabled={isUpdating}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isUpdating ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Đang cập nhật...
                </span>
              ) : (
                'Cập nhật ngay'
              )}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              disabled={isUpdating}
              className="px-4 py-2 text-sm font-medium text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 disabled:opacity-50 transition-colors"
            >
              Để sau
            </button>
          </div>
        </div>

        {/* Close button */}
        <button
          type="button"
          onClick={handleDismiss}
          disabled={isUpdating}
          className="flex-shrink-0 p-1 rounded hover:bg-primary-50 transition-colors"
          aria-label="Đóng"
        >
          <svg
            className="w-5 h-5 text-primary-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default PWAUpdatePrompt;
