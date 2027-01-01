import { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import MetaPixel from '@/components/MetaPixel';
import './globals.css';

const SITE_URL = 'https://aqarmakhraj.com';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#020617',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'عقار مخرج | المرجع الجريء للحقيقة والأمان العقاري في البصرة والعراق',
    template: '%s | عقار مخرج',
  },
  description:
    'لا تنغش بسعر ولا بسند ولا بمقاول. خريطة عقارات وإيجارات البصرة بأسعار معلنة، الفحص الهندسي قبل الشراء، 3 عروض ترميم وطاقة شمسية مجاناً، أفواج الشراء الجماعي، وشبكة الثقة لفحص السند.',
  keywords: [
    'عقارات البصرة',
    'شقق للبيع في البصرة',
    'ايجارات البصرة',
    'الفحص الهندسي قبل الشراء البصرة',
    'ترميم منازل البصرة',
    'طاقة شمسية البصرة',
    'أفواج الشراء الجماعي العراق',
    'عقار مخرج',
    'Aqar Makhraj',
  ],
  verification: {
    google: '72EjEFg8s_4noRf9tNTxDKIVFVHuqc9VB-aua5LtXho',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/brand-logo.png',
    apple: '/brand-logo.png',
  },
  openGraph: {
    type: 'website',
    locale: 'ar_IQ',
    url: SITE_URL,
    siteName: 'عقار مخرج — Aqar Makhraj',
    title: 'عقار مخرج | لا تنغش بسعر.. ولا بسند.. ولا بمقاول في البصرة',
    description:
      'خريطة البصرة بأسعار معلنة، 3 عروض ترميم وطاقة شمسية مجاناً، فحص هندسي وقانوني قبل الشراء، وأفواج الشراء الجماعي.',
    images: [
      {
        url: '/images/hero-iraq.jpg',
        width: 1200,
        height: 630,
        alt: 'عقار مخرج — المرجع الجريء لعقار البصرة والعراق',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'عقار مخرج | المرجع العقاري والهندسي في البصرة والعراق',
    description:
      'خريطة البصرة بأسعار معلنة، فحص هندسي قبل الشراء، 3 عروض ترميم وطاقة شمسية مجاناً، وأفواج الشراء الجماعي.',
    images: ['/images/hero-iraq.jpg'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'عقار مخرج - Aqar Makhraj',
  url: SITE_URL,
  logo: `${SITE_URL}/brand-logo.png`,
  description:
    'منصة عقارية وهندسية عراقية في البصرة تقدم خريطة أسعار معلنة، فحصاً هندسياً وقانونياً قبل الشراء، عروض ترميم وطاقة شمسية، وأفواج شراء جماعي.',
  areaServed: {
    '@type': 'City',
    name: 'Basra, Iraq',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+9647726394755',
    contactType: 'customer service',
    availableLanguage: ['Arabic', 'English'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-slate-50 text-slate-900 antialiased selection:bg-emerald-200 selection:text-emerald-950">
        <Suspense fallback={null}><MetaPixel /></Suspense>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}