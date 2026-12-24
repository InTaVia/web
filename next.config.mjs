/** @typedef {import('next').NextConfig} NextConfig */
/** @typedef {import('webpack').Configuration} WebpackConfig */
/** @typedef {import('~/config/i18n.config').Locale} Locale */

import createBundleAnalyzer from '@next/bundle-analyzer';
import { log } from '@stefanprobst/log';

const defaultLocale = /** @type {Locale} */ 'en';
const locales = /** @type {Array<Locale>} */ (['en']);

/** @type {NextConfig} */
const config = {
  /** Compression is handled by the traefik ingress, which also supports brotli and zstd. */
  compress: false,
  headers() {
    const headers = [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
      {
        source: '/assets/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, immutable, max-age=31536000',
          },
        ],
      },
    ];

    headers.push({
      source: '/:path*',
      headers: [
        {
          key: 'X-Robots-Tag',
          value: 'noindex, nofollow',
        },
      ],
    });

    log.warn('Indexing by search engines is disallowed.');

    return Promise.resolve(headers);
  },
  i18n: {
    defaultLocale,
    locales,
  },
  pageExtensions: ['page.tsx', 'api.ts'],
  reactStrictMode: true,
  output: 'standalone',
  /** Bundle instead of externalizing on the server, so the `mapbox-gl` alias applies (`react-three-map` imports `react-map-gl`). */
  transpilePackages: ['react-map-gl', 'react-three-map'],
  turbopack: {
    root: import.meta.dirname,
    resolveAlias: {
      'mapbox-gl': 'maplibre-gl',
      'react-three-map/maplibre': 'react-three-map/dist/maplibre/es/main.mjs',
    },
  },
  /**
   * Production builds use webpack (`next build --webpack`): with Turbopack, the standalone output
   * misses chunks of the built-in `_not-found` page, which turns every 404 into a 500.
   * `next dev` uses Turbopack. Keep in sync with the `turbopack` option.
   */
  webpack(/** @type {WebpackConfig} */ config) {
    /* eslint-disable no-param-reassign */
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      'mapbox-gl': 'maplibre-gl',
      /** Use the esm build on the server as well, because the commonjs build cannot `require` the esm-only `maplibre-gl`. */
      'react-three-map/maplibre': 'react-three-map/dist/maplibre/es/main.mjs',
    };

    /* eslint-enable no-param-reassign */
    return config;
  },
};

/** @type {Array<(config: NextConfig) => NextConfig>} */
const plugins = [createBundleAnalyzer({ enabled: process.env['BUNDLE_ANALYZER'] === 'enabled' })];

export default plugins.reduce((config, plugin) => {
  return plugin(config);
}, config);
