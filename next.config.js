/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverComponentsExternalPackages: ["mammoth", "pdf-parse", "xlsx"],
  },
};

module.exports = nextConfig;
