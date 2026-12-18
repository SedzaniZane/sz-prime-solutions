/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Netlify's deploy metadata is available at build time, not guaranteed at runtime.
  // Only these public values are embedded; never embed credentials.
  env: {
    SZ_PAYMENT_DEPLOY_CONTEXT: process.env.NETLIFY === 'true' ? (process.env.CONTEXT || '') : '',
    SZ_PAYMENT_DEPLOY_ORIGIN: process.env.NETLIFY === 'true' ? (process.env.DEPLOY_PRIME_URL || '') : '',
    SZ_PAYMENT_DEPLOY_SITE: process.env.NETLIFY === 'true' ? (process.env.SITE_NAME || '') : '',
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    ] }, {
      source: '/account/confirm',
      headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
    }, {
      source: '/contact',
      headers: [{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' }],
    }];
  },
};
export default nextConfig;
