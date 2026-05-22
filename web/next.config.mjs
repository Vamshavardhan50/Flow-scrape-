/** @type {import('next').NextConfig} */
const nextConfig = {
  serverRuntimeConfig: {
    maxDuration: 60000, // 600 seconds for server actions
  },
};

export default nextConfig;
