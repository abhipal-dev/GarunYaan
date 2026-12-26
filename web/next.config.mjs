// Separate development servers must not overwrite one another's route manifests.
const port = process.env.PORT || '3000';
const devDir = port === '3000' ? '.next-dev' : '.next-dev-' + port;
const rawInternal = (process.env.BACKEND_INTERNAL_URL || process.env.BACKEND_INTERNAL_HOST || '')
  .trim()
  .replace(/\/$/, '');
const internalApi = rawInternal
  ? rawInternal.startsWith('http')
    ? rawInternal
    : `https://${rawInternal}`
  : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === 'development' ? devDir : '.next'),
  async rewrites() {
    if (!internalApi) return [];
    return [
      {
        source: '/v1/:path*',
        destination: `${internalApi}/v1/:path*`,
      },
    ];
  },
  // The local API uses a same-site HttpOnly cookie and only listens on loopback.
  async redirects() {
    if (process.env.NEXT_PUBLIC_API_URL || process.env.NODE_ENV !== 'development') return [];
    return [{
      source: '/:path*',
      has: [{ type: 'host', value: '[0-9]+[.][0-9]+[.][0-9]+[.][0-9]+' }],
      destination: 'http://localhost:3000/:path*',
      permanent: false,
    }];
  },
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
