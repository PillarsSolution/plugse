import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // As regras para agentes ficam no AGENTS.md da raiz; o Next não deve gerar outro aqui.
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ["@plugse/ui"],
};

export default nextConfig;
