import { defineConfig, loadEnv } from 'vite';

import { sveltekit } from '@sveltejs/kit/vite';
import react from '@vitejs/plugin-react';
import mkcert from 'vite-plugin-mkcert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dashboardDir = path.dirname(fileURLToPath(import.meta.url));

function watchWorkspaceSources() {
  return {
    name: 'watch-workspace-sources',
    configureServer(server) {
      server.watcher.add(path.resolve(dashboardDir, '../../packages/ui/src'));
      server.watcher.add(path.resolve(dashboardDir, '../../packages/utils/dist'));
    }
  };
}

function eastRiverFaviconDev() {
  const faviconPath = path.resolve(dashboardDir, 'static/landing/east-river/favicon.ico');
  const eastRiverHosts = new Set(['eastriver.wdcep.com', 'www.eastriver.wdcep.com']);
  const eastRiverSiteNames = new Set(['east-river', 'sankofa-futures']);

  return {
    name: 'east-river-favicon-dev',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }

        const url = new URL(req.url ?? '/', 'http://localhost');
        if (url.pathname !== '/favicon.ico') {
          next();
          return;
        }

        const hostHeader = String(req.headers.host || '')
          .trim()
          .toLowerCase();
        const hostname = hostHeader.startsWith('[')
          ? hostHeader.slice(1, hostHeader.indexOf(']'))
          : hostHeader.split(':')[0];
        const cookie = String(req.headers.cookie || '');
        const cookieOrg = cookie
          .split(';')
          .map((part) => part.trim())
          .find((part) => part.startsWith('_orgSiteName='))
          ?.slice('_orgSiteName='.length);
        let cookieSiteName = '';
        if (cookieOrg) {
          try {
            cookieSiteName = decodeURIComponent(cookieOrg);
          } catch {
            cookieSiteName = '';
          }
        }

        const requestedOrg = url.searchParams.get('org') || cookieSiteName;
        const subdomain = hostname.split('.')[0];
        const eastRiver =
          process.env.PUBLIC_IS_SELFHOSTED === 'true' ||
          eastRiverHosts.has(hostname) ||
          eastRiverSiteNames.has(subdomain) ||
          eastRiverSiteNames.has(requestedOrg);

        if (!eastRiver) {
          next();
          return;
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'image/x-icon');
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
        if (req.method === 'HEAD') {
          res.end();
          return;
        }

        fs.createReadStream(faviconPath).pipe(res);
      });
    }
  };
}

export default ({ mode }) => {
  process.env = { ...process.env, ...loadEnv(mode, process.cwd()) };
  const useHttps = process.env.HTTPS === 'true' || process.env.VITE_USE_HTTPS_ON_LOCALHOST === 'true';
  const host = process.env.HOST || (useHttps ? '0.0.0.0' : undefined);

  return defineConfig({
    css: {
      preprocessorOptions: {
        scss: {
          silenceDeprecations: ['legacy-js-api']
        }
      }
    },
    plugins: [
      watchWorkspaceSources(),
      eastRiverFaviconDev(),
      sveltekit(),
      react({ include: /\.[jt]sx$/ }),
      ...(useHttps ? [mkcert()] : [])
    ],
    server: {
      host,
      fs: {
        // `..` is `apps/` — covers the dashboard's own files. `../../packages`
        // is required so Vite's `@fs` route can serve dynamic imports that
        // workspace packages (e.g. `@cio/ui/custom/editor`) emit as absolute
        // paths into their own source tree. Without it, dev 403s on those
        // `@fs/.../packages/ui/...` URLs.
        allow: ['..', '../../packages']
      },
      watch: {
        ignored: ['**/node_modules/!(@cio)/**', '**/.git/**']
      }
    },
    build: {
      sourcemap: true,
      target: 'es2020'
    },
    ssr: {
      // svelte-motion uses directory imports without `/index.js`; Node ESM fails unless bundled for SSR.
      noExternal: [
        'svelte-sonner',
        'layerchart',
        'svelte-toolbelt',
        'tldts',
        'tldts-core',
        'svelte-motion',
        'svelte-inview'
      ]
    },
    optimizeDeps: {
      entries: ['src/routes/**/+*.{js,ts,svelte}'],
      include: [
        '@cio/api/rpc-types',
        // Pre-bundle layerchart via esbuild so its internal circular dependencies
        // are flattened before Vite SSR evaluates them. Without this, Vite's SSR
        // transform hits a "not yet fully initialized" circular-dep error.
        'layerchart'
      ],
      // Workspace packages must be processed by Svelte/Vite (not pre-bundled)
      // so HMR fires when editing files under packages/*.
      exclude: ['@cio/ui', '@cio/utils', '@cio/question-types']
    },
    resolve: {
      mainFields: ['browser']
    }
  });
};

// function getSentryConfig(params: any) {
//   const { VITE_SENTRY_AUTH_TOKEN, VITE_SENTRY_ORG_NAME, VITE_SENTRY_PROJECT_NAME } = params || {};
//   if (VITE_SENTRY_AUTH_TOKEN) {
//     return {
//       url: 'https://sentry.io',
//       authToken: VITE_SENTRY_AUTH_TOKEN,
//       org: VITE_SENTRY_ORG_NAME,
//       project: VITE_SENTRY_PROJECT_NAME,
//       options: {
//         telemetry: false,
//       }
//     };
//   }
//   return {};
// }
