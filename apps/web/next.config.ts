import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // As regras para agentes ficam no AGENTS.md da raiz; o Next não deve gerar outro aqui.
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ["@plugse/platform", "@plugse/db", "@plugse/ui"],
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],
};

export default nextConfig;
