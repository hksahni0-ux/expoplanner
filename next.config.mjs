/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Prevent client-side router cache from serving stale RSC payloads for dynamic pages.
    // Without this, navigating away and back shows the pre-save snapshot even though the DB
    // was updated successfully.
    staleTimes: { dynamic: 0 },
    // Load Prisma natively at runtime instead of webpack-bundling it.
    // Without this, webpack bundles @prisma/client before the symlink is resolved,
    // so new models (Show, Activity) added after the initial install are not visible.
    serverComponentsExternalPackages: ["@prisma/client", "bcryptjs"],
  },
  images: {
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        canvas: false,
      }
    }
    return config
  },
}

export default nextConfig;
