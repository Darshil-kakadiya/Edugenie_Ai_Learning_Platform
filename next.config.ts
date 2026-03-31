import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["puppeteer", "nodemailer"],
  reactCompiler: true,
};

export default nextConfig;