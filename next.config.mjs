import dns from 'node:dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Keep off during ongoing migration to avoid double-render issues
  // TypeScript errors are suppressed during build — enable gradually as types are fixed
  typescript: {
    ignoreBuildErrors: true,
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com', // Google Auth avatars
      },
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts', 'firebase', 'firebase-admin', 'framer-motion', 'date-fns', 'lodash'],
  },

  allowedDevOrigins: ['127.0.0.1', 'localhost', '192.168.1.47', '192.168.1.*'],
  output: "standalone",
  serverExternalPackages: ['@react-pdf/renderer'],

  // NOTE: outputFileTracingExcludes removed — firebase-tools esbuild (v0.28 vs ^0.19)
  // cannot parse the nested object and crashes the Cloud Function deploy.
  // Re-apply bundle optimization via a firebase-tools-compatible method.


  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        child_process: false,
      };
    }
    return config;
  },

  async rewrites() {
    return [
      {
        source: '/supplier/lotusland',
        destination: '/b2b/lotusland',
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: '/collection/protocols',
        destination: '/proto',
        permanent: true,
      },
      {
        source: '/protocols',
        destination: '/proto',
        permanent: true,
      },
      {
        source: '/protocol',
        destination: '/proto',
        permanent: true,
      },
      {
        source: '/product/:slug',
        destination: '/p/:slug',
        permanent: true,
      },
      {
        source: '/p/bpc',
        destination: '/p/bpc-157',
        permanent: true,
      },
      {
        source: '/auth/login',
        destination: '/login',
        permanent: false,
      },
      {
        source: '/auth',
        destination: '/login',
        permanent: false,
      },
      {
        source: '/auth/login',
        destination: '/login',
        permanent: false,
      },
      {
        source: '/workplace',
        destination: '/admin/catalog',
        permanent: false,
      },
      {
        source: '/workspace',
        destination: '/admin/catalog',
        permanent: false,
      },
      {
        source: '/wholesaler-dashboard',
        destination: '/wholesaler',
        permanent: false,
      },
      {
        source: '/pharmacy-dashboard',
        destination: '/pharmacy',
        permanent: false,
      },
      {
        source: '/saved',
        destination: '/cart',
        permanent: false,
      },
      {
        source: '/saved/:path*',
        destination: '/cart',
        permanent: false,
      },
      {
        source: '/catalog',
        destination: '/c/CAT-MU9L9GBN',
        permanent: false,
      },
      {
        source: '/protocol/:slug',
        destination: '/proto/:slug',
        permanent: true,
      },
      {
        source: '/intake',
        destination: '/rx/intake',
        permanent: true,
      },
      {
        source: '/b2b/colway-prices',
        destination: '/pricing/colway',
        permanent: true,
      },
      {
        source: '/pricing/24genomics',
        destination: '/pricing/24genetics',
        permanent: true,
      },
      {
        source: '/medical',
        destination: '/doctor',
        permanent: false,
      },
      {
        source: '/medical/patients',
        destination: '/doctor/patients',
        permanent: false,
      },
      {
        source: '/orders/history',
        destination: '/orders',
        permanent: false,
      },
      {
        source: '/nutri/:slug',
        destination: '/nutritionist/:slug',
        permanent: true,
      },
      {
        source: '/pharmacy/labels',
        destination: '/labels',
        permanent: false,
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: '/llms.txt',
        destination: '/api/llms',
      },
      {
        source: '/llms-full.txt',
        destination: '/api/llms-full',
      },
      {
        source: '/openapi-atlas-peptides.json',
        destination: '/api/public/peptides-directory?format=openapi',
      },
      {
        source: '/.well-known/ai-plugin.json',
        destination: '/api/ai-plugin',
      },
    ];
  },
};

export default async function config() {
  if (process.env.ANALYZE === 'true') {
    try {
      const bundleAnalyzer = (await import('@next/bundle-analyzer')).default;
      return bundleAnalyzer({ enabled: true })(nextConfig);
    } catch {
      return nextConfig;
    }
  }
  return nextConfig;
}

