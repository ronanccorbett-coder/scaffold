import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Scaffold admin',
  description: 'Content and operations panel for the Scaffold app.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-NZ">
      <body>{children}</body>
    </html>
  );
}
