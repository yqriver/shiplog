import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["iron-session", "nodemailer"],
};

export default nextConfig;
