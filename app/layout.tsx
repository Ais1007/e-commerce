import type { Metadata } from 'next';
import { Space_Grotesk, Instrument_Sans, Space_Mono } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/components/providers/StoreProvider';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KENDASTORE — Katalog Kendaraan & Pembayaran Langsung Midtrans',
  description:
    'Katalog kendaraan listrik, motor harian, mobil kompak, dan aksesori resmi dengan status stok real-time dan pembayaran terverifikasi Midtrans Snap.',
  openGraph: {
    title: 'KENDASTORE — Katalog Kendaraan & Pembayaran Langsung Midtrans',
    description:
      'Pilih motor listrik, motor harian, mobil kompak, dan aksesori resmi dengan checkout terverifikasi Midtrans Snap.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KENDASTORE — Katalog Kendaraan & Pembayaran Langsung Midtrans',
    description:
      'Katalog kendaraan listrik, motor harian, mobil kompak, dan aksesori resmi dengan pembayaran Midtrans Snap.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${spaceGrotesk.variable} ${instrumentSans.variable} ${spaceMono.variable}`}
    >
      <body suppressHydrationWarning className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
