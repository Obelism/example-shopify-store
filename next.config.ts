import type { NextConfig } from "next";

import { HOME_PATH } from "./lib/cms";
import { withShopConfig } from "./lib/config/server";

// Top-level routes of the app itself; any other single segment is a Storyblok page.
const APP_ROUTES =
  "account|api|blogs|cart|collections|md|pages|policies|products|search|sitemap|works";

// Storyblok's Visual Editor shows the routes that render its content in a frame; it serves every space, so nothing else may be framed by it.
const STORYBLOK_FRAMED_ROUTES = [
  "/",
  `/:slug((?!(?:${APP_ROUTES})$)[a-z0-9-]+)`,
  "/collections/:handle((?!all$)[^/]+)",
  "/products/:handle",
];

function frameAncestors(source: string, value: string) {
  return {
    headers: [{ key: "Content-Security-Policy", value: `frame-ancestors ${value}` }],
    source,
  };
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    // A later match overrides an earlier one with the same key, so each response gets one policy.
    return [
      frameAncestors("/:path*", "'self'"),
      ...STORYBLOK_FRAMED_ROUTES.map((source) =>
        frameAncestors(source, "'self' https://app.storyblok.com"),
      ),
    ];
  },
  images: {
    deviceSizes: [1320, 1920],
    imageSizes: [],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        hostname: "cdn.shopify.com",
        protocol: "https",
      },
    ],
    unoptimized: !!process.env.V0_CALLBACK_URL,
  },
  partialPrefetching: true,
  // The `powered-by` header from lib/auth/request.ts already names Next.js.
  poweredByHeader: false,
  reactCompiler: true,
  async redirects() {
    // The Visual Editor opens the home story at its slug.
    return [{ destination: "/", permanent: false, source: `/${HOME_PATH}` }];
  },
};

export default withShopConfig(nextConfig);
