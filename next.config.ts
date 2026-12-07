import type { NextConfig } from "next";

import { HOME_PATH } from "./lib/cms";
import { withShopConfig } from "./lib/config/server";

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return [
      {
        // Storyblok's Visual Editor shows the site in a frame.
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' https://app.storyblok.com",
          },
        ],
        source: "/:path*",
      },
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
