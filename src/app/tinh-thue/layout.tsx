import type { Metadata } from 'next';

const baseUrl = 'https://thue.1devops.io';

export const metadata: Metadata = {
  title: 'Tính thuế, lương GROSS NET, bảo hiểm 2026 và 2027',
  description:
    'Hơn 40 công cụ: thuế TNCN, GROSS-NET, quyết toán, thưởng Tết, hộ kinh doanh, TNDN, trước bạ, nhập khẩu. Mỗi mức gắn với ngày hiệu lực, xem được từ 2027.',
  keywords: [
    'tính thuế TNCN',
    'tính thuế trực tuyến',
    'GROSS NET',
    'quyết toán thuế',
    'thuế thưởng Tết',
    'thuế ESOP',
    'lương tăng ca',
    'giảm trừ gia cảnh',
    'bảo hiểm xã hội',
    'thuế 2026',
    'thuế 2027',
  ],
  alternates: {
    canonical: `${baseUrl}/tinh-thue/`,
  },
  openGraph: {
    title: 'Tính thuế, lương GROSS NET, bảo hiểm 2026 và 2027',
    description:
      'Hơn 40 công cụ: thuế TNCN, GROSS-NET, quyết toán, thưởng Tết, hộ kinh doanh, TNDN, trước bạ, nhập khẩu. Mỗi mức gắn với ngày hiệu lực, xem được từ 2027.',
    url: `${baseUrl}/tinh-thue/`,
    type: 'website',
    locale: 'vi_VN',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Công cụ Tính Thuế TNCN 2026',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tính thuế, lương GROSS NET, bảo hiểm 2026 và 2027',
    description:
      'Hơn 40 công cụ: thuế TNCN, GROSS-NET, quyết toán, thưởng Tết, hộ kinh doanh, TNDN, trước bạ, nhập khẩu. Mỗi mức gắn với ngày hiệu lực, xem được từ 2027.',
    images: ['/og-image.png'],
  },
};

// SoftwareApplication schema for the calculator tool
const calculatorSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Công cụ Tính Thuế TNCN 2026',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Any',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'VND',
  },
  featureList: [
    'So sánh thuế, bảo hiểm hiện nay với mức từ 2027',
    'Tính thuế TNCN theo luật cũ và mới',
    'Quy đổi lương GROSS - NET',
    'Tính lương tăng ca',
    'Quyết toán thuế năm',
    'Tính thuế thưởng Tết, lương tháng 13',
    'Tính thuế ESOP/cổ phiếu',
    'So sánh thuế theo năm',
    'Tra cứu biểu thuế lũy tiến',
    'Thuế TNDN, tiêu thụ đặc biệt, trước bạ, đất phi nông nghiệp, nhập khẩu, bảo vệ môi trường, GTGT',
  ],
};

// BreadcrumbList schema
const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Trang chủ',
      item: baseUrl,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Công cụ tính thuế',
      item: `${baseUrl}/tinh-thue/`,
    },
  ],
};

export default function TinhThueLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(calculatorSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {children}
    </>
  );
}
