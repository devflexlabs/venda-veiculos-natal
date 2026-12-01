import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Evita que o Next confunda a raiz do workspace com algum package-lock.json de um nível acima (~/www).
  outputFileTracingRoot: path.resolve(__dirname),
};

export default nextConfig;
