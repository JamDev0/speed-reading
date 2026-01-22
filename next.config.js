/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Web Worker support
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
