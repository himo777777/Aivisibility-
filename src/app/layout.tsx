import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'AI Visibility Snapshot – Syns ditt företag när kunder frågar AI?',
    template: '%s | AI Visibility Snapshot',
  },
  description:
    'Vi testar om ditt företag dyker upp när potentiella kunder frågar AI efter bästa leverantören i din bransch och stad.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="sv">
      <body className="antialiased">{children}</body>
    </html>
  );
}
