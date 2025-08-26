/** @type {import('next').NextConfig} */
const nextConfig = {
  // Removed 'output: export' for fullstack deployment
  // Backend handles all API routes, frontend just builds components
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  distDir: 'out'
}

module.exports = nextConfig
