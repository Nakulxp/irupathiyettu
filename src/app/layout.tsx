import type { Metadata } from 'next';
import { Cormorant_Garamond, Outfit, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['600', '700'],
});

const outfit = Outfit({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['500', '700'],
});

export const metadata: Metadata = {
  title: 'Irupathiyettu (28) · Traditional Kerala Card Game',
  description:
    'Play 28 (Irupathiyettu) — the classic four-player Kerala household trick-taking card game on a tactile Monsoon Banana Leaf 3D tabletop with Kathakali court art.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${outfit.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0E2118] text-[#FAF6EC] font-sans selection:bg-[#DFB858]/30 selection:text-[#FAF6EC]">
        {children}
      </body>
    </html>
  );
}
