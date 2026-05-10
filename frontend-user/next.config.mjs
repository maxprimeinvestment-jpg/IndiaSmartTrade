/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  poweredByHeader: false,
  transpilePackages: [],
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
