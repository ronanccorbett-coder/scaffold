import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The admin panel is private and every page depends on who's signed in, so
  // Cache Components (built for cacheable public pages) is off. See docs/decisions.md.
  transpilePackages: ['@scaffold/content-schema', '@scaffold/shared'],
};

export default nextConfig;
