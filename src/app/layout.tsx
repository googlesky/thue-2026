import type { Metadata, Viewport } from 'next';
import pkg from '../../package.json';
import { Be_Vietnam_Pro, IBM_Plex_Mono } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { ThemeProvider, themeScript } from '@/contexts/ThemeContext';
import { PWAProvider } from '@/components/ui';

const GA_MEASUREMENT_ID = 'G-E2MGYR8HY4';

// Chữ chính: Be Vietnam Pro - thiết kế cho tiếng Việt, dấu thanh chuẩn
const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-sans',
  preload: true,
});

// Chữ số liệu: IBM Plex Mono - số tiền, số hiệu văn bản (chất sổ kế toán)
const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-mono',
  preload: false,
});

const title = `${SITE_NAME}, ví bạn đổi bao nhiêu? Tính thuế, lương, bảo hiểm`;
const description =
  'Tính ra tiền phần thay đổi của năm 2027: lương thực nhận, xăng, GTGT 8% lên 10%, bia, nước ngọt, thuốc lá. Kèm 51 công cụ thuế và lương. Miễn phí.';

export const metadata: Metadata = {
  // Basic metadata
  title: {
    default: title,
    template: `%s | ${SITE_NAME}`,
  },
  description,
  keywords: [
    'thuế TNCN',
    'thuế thu nhập cá nhân',
    'tính thuế 2026',
    'tính thuế 2027',
    'thay đổi thuế 2027',
    'lương tối thiểu vùng 2027',
    'luật thuế mới',
    'thuế Việt Nam',
    'GROSS NET',
    'quyết toán thuế',
    'giảm trừ gia cảnh',
    'biểu thuế lũy tiến',
    'thuế thưởng Tết',
    'thuế ESOP',
    'thuế cổ phiếu',
    'bảo hiểm xã hội',
    'BHXH',
    'thuế thu nhập',
    'tax calculator Vietnam',
    'thuế người nước ngoài',
    'expatriate tax Vietnam',
    'thuế lao động nước ngoài',
    'quy chế cư trú 183 ngày',
    'hiệp định tránh đánh thuế hai lần',
    'thuế cho thuê nhà',
    'thuế chứng khoán',
    'thuế chuyển nhượng cổ phần',
    'thuế lương hưu',
    'tính lương tăng ca',
    'thuế hộ kinh doanh',
    'thuế thu nhập doanh nghiệp',
    'thuế tiêu thụ đặc biệt',
    'lệ phí trước bạ ô tô',
    'thuế đất phi nông nghiệp',
    'thuế nhập khẩu',
    'thuế bảo vệ môi trường xăng',
  ],
  authors: [{ name: '1DevOps' }],
  creator: '1DevOps',
  publisher: '1DevOps',

  // Canonical URL - ensure consistent URL format
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: SITE_URL + '/',
  },

  // Open Graph
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title,
    description,
    images: [
      {
        url: '/og-2027.png',
        width: 1200,
        height: 630,
        alt: `${SITE_NAME}: thuế, bảo hiểm trước và sau 01/01/2027`,
        type: 'image/png',
      },
    ],
    countryName: 'Vietnam',
    determiner: 'auto',
  },

  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    site: '@1devops',
    creator: '@1devops',
    title,
    description,
    images: ['/og-2027.png'],
  },

  // Icons
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },

  // Manifest
  manifest: '/manifest.json',

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Verification (add your own verification codes)
  // verification: {
  //   google: 'your-google-verification-code',
  // },

  // Category
  category: 'finance',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#223349',
};

// JSON-LD Structured Data - Enhanced for better SEO
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  alternateName: 'Tính Thuế TNCN',
  description,
  url: SITE_URL,
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript. Modern browser recommended.',
  softwareVersion: pkg.version,
  datePublished: '2025-12-01',
  dateModified: new Date().toISOString(),
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'VND',
  },
  author: {
    '@type': 'Organization',
    name: '1DevOps',
    url: 'https://1devops.io',
  },
  publisher: {
    '@type': 'Organization',
    name: '1DevOps',
    url: 'https://1devops.io',
  },
  inLanguage: 'vi-VN',
  isAccessibleForFree: true,
  featureList: [
    'So sánh thuế, bảo hiểm năm 2026 với mức từ 2027',
    'Tính thuế TNCN theo luật cũ và mới',
    'Quy đổi lương GROSS - NET',
    'Tính lương tăng ca',
    'Quyết toán thuế năm',
    'Tính thuế thưởng Tết, lương tháng 13',
    'Tính thuế ESOP/cổ phiếu',
    'So sánh thuế theo năm',
    'Tra cứu biểu thuế lũy tiến',
    'Tra cứu bảo hiểm xã hội',
    'Tính thuế người nước ngoài (Expatriate Tax)',
    'Tính thuế hộ kinh doanh, cho thuê nhà',
    'Tính thuế thu nhập doanh nghiệp',
    'Tính thuế tiêu thụ đặc biệt theo lộ trình đến 2031',
    'Tính lệ phí trước bạ nhà đất, ô tô, xe máy',
    'Tính thuế đất phi nông nghiệp',
    'Tính thuế nhập khẩu, thuế bảo vệ môi trường, thuế GTGT',
    'Hiệp định tránh đánh thuế hai lần',
    'Ước tính lương hưu BHXH',
  ],
  screenshot: `${SITE_URL}/og-2027.png`,
  image: `${SITE_URL}/og-2027.png`,
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': SITE_URL,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        {/* Theme script - prevent flash of wrong theme */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Critical: Preconnect to font origins first */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* DNS prefetch for analytics (lower priority) */}
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />
        {/* Preload GA script for faster analytics initialization */}
        <link
          rel="preload"
          href={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          as="script"
        />
        {/* JSON-LD Structured Data - non-blocking */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {/* Organization Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: '1DevOps',
              url: 'https://1devops.io',
              sameAs: ['https://github.com/googlesky/thue-2026'],
            }),
          }}
        />
      </head>
      <body className={`${beVietnam.variable} ${plexMono.variable} font-sans`}>
        <ThemeProvider>
          <PWAProvider>
            {/* Skip to main content link for keyboard users */}
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-primary-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-300 focus:ring-offset-2"
            >
              Chuyển đến nội dung chính
            </a>
            {children}
          </PWAProvider>
        </ThemeProvider>
        {/* Google Analytics */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
      </body>
    </html>
  );
}
