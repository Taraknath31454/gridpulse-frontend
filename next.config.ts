import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Same-origin Gateway forwarding lives in app/api/[...path]/route.ts.
};

export default nextConfig;
