import type { Metadata } from 'next';
import { Noto_Sans_Georgian, Noto_Serif_Georgian } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const sans = Noto_Sans_Georgian({ subsets: ['georgian', 'latin'], variable: '--sans' });
const serif = Noto_Serif_Georgian({ subsets: ['georgian', 'latin'], variable: '--serif' });

export const metadata: Metadata = {
  title: 'ML პროექტი',
  description: 'ატვირთე ცხრილი, ნახე მონაცემები და გაწვრთენი მოდელი.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ka" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
