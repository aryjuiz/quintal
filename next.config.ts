import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Capas das músicas (iTunes e Deezer), sempre por /_next/image: o
    // navegador da pessoa não fala direto com essas CDNs.
    remotePatterns: [
      { protocol: "https", hostname: "*.mzstatic.com", pathname: "/**" },
      { protocol: "https", hostname: "*.dzcdn.net", pathname: "/**" },
      // Protótipo do feed: capas do Open Library (o redirecionamento para o
      // archive.org é seguido sem passar por estes padrões) e fotos, rostos e
      // pôster do Wikimedia. Sem query string.
      {
        protocol: "https",
        hostname: "covers.openlibrary.org",
        pathname: "/b/id/**",
        search: "",
      },
      // Pôsteres de filmes e séries do TMDB, só no tamanho w342.
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/w342/**",
        search: "",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/wikipedia/**",
        search: "",
      },
    ],
  },
};

export default nextConfig;
