import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Só as capas das músicas (iTunes e Deezer), sempre por /_next/image: o
    // navegador da pessoa não fala direto com essas CDNs.
    remotePatterns: [
      { protocol: "https", hostname: "*.mzstatic.com", pathname: "/**" },
      { protocol: "https", hostname: "*.dzcdn.net", pathname: "/**" },
    ],
  },
};

export default nextConfig;
