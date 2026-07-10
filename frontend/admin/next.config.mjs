/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      fallback: [
        {
          source: '/api/:path*',
          destination: 'http://127.0.0.1:3005/api/:path*', // Proxy to Backend
        },
      ]
    }
  },
};

export default nextConfig;

