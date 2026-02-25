import withPWA from 'next-pwa';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    resolveAlias: {
      '@mediapipe/pose': './lib/shims/mediapipe-pose.js',
    },
  },
  serverExternalPackages: [
    '@tensorflow/tfjs',
    '@tensorflow-models/pose-detection',
    '@mediapipe/pose',
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    config.experiments = {
      asyncWebAssembly: true,
      layers: true,
    };
    config.output.webassemblyModuleFilename = 'static/wasm/[modulehash].wasm';
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'webassembly/async',
    });
    // Alias @mediapipe/pose to a shim to avoid SSR/client bundling issues
    config.resolve.alias['@mediapipe/pose'] = path.resolve(__dirname, 'lib/shims/mediapipe-pose.js');
    return config;
  },
};

export default withPWA({
  dest: 'public',
  register: '/sw.js',
  skipWaiting: true,
  buildExcludes: [/middleware-manifest\.json$/],
  runtimeCaching: [
    // Cache TensorFlow.js model files from TFHub (downloaded on first use)
    {
      urlPattern: /^https:\/\/tfhub\.dev\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'tfhub-models',
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    // Cache TF model JSON and weight shards from Google storage
    {
      urlPattern: /^https:\/\/storage\.googleapis\.com\/tfjs-models\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'tf-model-weights',
        expiration: {
          maxEntries: 30,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    // Cache WASM binaries from jsDelivr CDN
    {
      urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/@tensorflow\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'tf-wasm-cdn',
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
  ],
})(nextConfig);
