/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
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
      source: '/privacy',
      headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
    }, {
      source: '/contact',
      headers: [{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' }],
    }];
  },
};
export default nextConfig;
