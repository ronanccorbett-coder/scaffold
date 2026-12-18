import { brand, minTapTarget, radius, space, type } from '@scaffold/shared/design-tokens';
import type { Metadata } from 'next';

import { env } from '@/lib/env';

import './globals.css';

export const metadata: Metadata = {
  title: 'Scaffold admin',
  description: 'Lesson editing, review and publishing for the Scaffold app.',
  robots: { index: false, follow: false },
};

/** Every colour and size comes from the shared design tokens (CLAUDE.md: visual rules). */
function tokenCss(): string {
  const vars = (mode: 'light' | 'dark') =>
    Object.entries(brand.palettes[mode])
      .map(([k, v]) => `--${k}:${v};`)
      .join('');
  const sizes =
    Object.entries(space)
      .map(([k, v]) => `--space-${k}:${v}px;`)
      .join('') +
    Object.entries(radius)
      .map(([k, v]) => `--radius-${k}:${v}px;`)
      .join('') +
    `--tap:${minTapTarget}px;--text-body:${type.body.size}px;--text-title:${type.title.size}px;--text-display:${type.display.size}px;`;
  return `:root{${vars('light')}${sizes}}@media (prefers-color-scheme: dark){:root{${vars('dark')}}}`;
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-NZ">
      <head>
        <style>{tokenCss()}</style>
      </head>
      <body>
        {env.appEnv !== 'production' ? (
          <div className={`env-banner env-${env.appEnv}`} role="status">
            {env.appEnv === 'staging' ? 'STAGING: test copy' : 'LOCAL: your computer only'}
          </div>
        ) : null}
        {children}
      </body>
    </html>
  );
}
