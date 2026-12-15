/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next'),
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
