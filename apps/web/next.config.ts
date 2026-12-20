import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@aranya/core', '@aranya/db', '@aranya/events', '@aranya/accounting', '@aranya/inventory', '@aranya/hospitality'],
  cacheComponents: false,
};

export default nextConfig;
