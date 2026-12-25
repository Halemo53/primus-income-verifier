import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { WalletProvider } from '@/components/wallet-context';
import { AppShell } from '@/components/AppShell';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Primus Income Verifier — zkTLS Proof of Income',
  description:
    'Privacy-preserving Proof of Income verification powered by Primus zkTLS. Prove monthly salary or annual income thresholds without exposing payslips, bank statements, or credentials.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: 'Primus Income Verifier — zkTLS Proof of Income',
    description:
      'Prove your income meets a threshold without exposing your payslip. Powered by Primus zkTLS with optional BNB Chain Testnet anchoring.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Primus Income Verifier — zkTLS Proof of Income',
    description:
      'Prove your income meets a threshold without exposing your payslip. Powered by Primus zkTLS.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        className="min-h-screen flex flex-col bg-[#050505] text-[#F5F5F5]"
        suppressHydrationWarning
      >
        <WalletProvider>
          <AppShell>{children}</AppShell>
        </WalletProvider>
      </body>
    </html>
  );
}
