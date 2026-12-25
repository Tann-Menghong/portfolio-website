import type { NextConfig } from "next";

/** Vercel and Netlify have no permanent disk, so the site can't start there without a hosted database. */
const needsDatabase =
  Boolean(process.env.VERCEL || process.env.NETLIFY) && !process.env.DATABASE_URL && !process.env.TURSO_DATABASE_URL;

const nextConfig: NextConfig = {
  // The Docker image sets this to get a self-contained server bundle.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // Long case studies and full page documents travel through server actions.
      bodySizeLimit: "4mb",
    },
  },
  // Migrations are read from disk the first time the server touches the database.
  outputFileTracingIncludes: {
    "/**": ["./drizzle/**/*"],
  },
  // Until there is one, every address explains how to connect it.
  async rewrites() {
    return needsDatabase ? { beforeFiles: [{ source: "/:path*", destination: "/api/connect-database" }] } : [];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
