/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // proxy.ts buffers request bodies (default 10 MB); allow a 10 MB PDF plus multipart overhead.
  experimental: { proxyClientMaxBodySize: '11mb' },
}

export default nextConfig