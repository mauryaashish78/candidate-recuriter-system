import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: {
    autoPreload: true,
  },
  allowedDevOrigins: ["192.168.0.115", "localhost", "127.0.0.1"],
};

export default nextConfig;
