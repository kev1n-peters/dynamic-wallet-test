import type { NextConfig } from "next";

// Bundle analyzer setup
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

const nextConfig: NextConfig = {
  // Production optimizations
  compress: true,
  productionBrowserSourceMaps: false,

  // Webpack configuration
  webpack: (config, { dev }) => {
    // Add polyfill externals for Dynamic (required for Dynamic to work)
    config.externals.push("pino-pretty", "lokijs", "encoding");

    // Development-specific configurations
    if (dev) {
      // Better source maps for debugging in development
      config.devtool = "eval-source-map";
    }

    // Production-specific optimizations
    if (!dev) {
      // Ensure minification is enabled in production
      config.optimization = {
        ...config.optimization,
        minimize: true,
      };
    }

    return config;
  },

  // Performance optimizations
  experimental: {
    // Optimize Dynamic package imports
    optimizePackageImports: [
      "@dynamic-labs/sdk-react-core",
      "@dynamic-labs/ethereum",
      "@dynamic-labs/solana",
      "@dynamic-labs/sui"
    ],
  },

  // Output configuration for different deployment scenarios
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

// Export with bundle analyzer
export default withBundleAnalyzer(nextConfig);
