import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No standalone output - regular Next.js build for development
  // Enable source maps for debugging
  productionBrowserSourceMaps: true,

  // Webpack configuration for debugging
  webpack: (config) => {
    // Better source maps for debugging
    config.devtool = "eval-source-map";

    // Disable minification for readable code
    config.optimization = {
      ...config.optimization,
      minimize: false,
    };

    // Add polyfill externals for Dynamic
    config.externals.push("pino-pretty", "lokijs", "encoding");

    return config;
  },

  // Development specific settings
  compress: false,
};

export default nextConfig;
