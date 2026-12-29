import { createHash } from 'node:crypto';
import { appendFileSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { build, defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import {
  BUILD_ID_FILE,
  formatBuildId,
  gitRunner,
  readGitState,
} from './scripts/deploy/build-id.mjs';
import { buildPrecacheManifest } from './src/sw/precache.ts';

// Must stay a prefix of the CSP header in public/_headers (stage 40, ADR-0008).
// Stage 40 reads this line with sed, so it must stay on one line.
// prettier-ignore
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; base-uri 'self'; worker-src 'self'";

// Build only: the dev server needs inline scripts for React Refresh (ADR-0001).
function cspMetaPlugin(): Plugin {
  return {
    name: 'werkstoffkompass-csp-meta',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}

// Build only: dist/build-id.json tells deploy.sh which commit this build belongs to (ADR-0013, US-023).
function buildIdPlugin(): Plugin {
  let root: string;
  return {
    name: 'werkstoffkompass-build-id',
    apply: 'build',
    configResolved(resolved) {
      root = realpathSync(resolved.root);
    },
    generateBundle() {
      const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
        version: string;
      };
      this.emitFile({
        type: 'asset',
        fileName: BUILD_ID_FILE,
        source: formatBuildId({ ...readGitState(gitRunner(root), root), version }),
      });
    },
  };
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

// Build only: bundles src/sw/sw.ts as the standalone dist/sw.js (no imports, ADR-0009) once the
// rest of dist/ (incl. public/) is complete, and injects the precache manifest as `__WK_PRECACHE__`.
function serviceWorkerPlugin(): Plugin {
  let config: ResolvedConfig;
  let mainBuildWritten = false;
  return {
    name: 'werkstoffkompass-sw',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      config = resolved;
    },
    writeBundle() {
      mainBuildWritten = true;
    },
    async closeBundle() {
      // A failed main build must not produce a worker that precaches a half-written dist/.
      if (!mainBuildWritten) return;
      const outDir = resolve(config.root, config.build.outDir);
      const distFiles = listFiles(outDir).map((file) => ({
        path: relative(outDir, file).split(sep).join('/'),
        content: new Uint8Array(readFileSync(file)),
      }));
      const manifest = buildPrecacheManifest(distFiles, (data) =>
        createHash('sha256').update(data).digest('hex'),
      );
      await build({
        configFile: false,
        root: config.root,
        logLevel: 'warn',
        publicDir: false,
        define: { __WK_PRECACHE__: JSON.stringify(manifest) },
        build: {
          outDir,
          emptyOutDir: false,
          copyPublicDir: false,
          target: 'es2022',
          lib: {
            entry: resolve(config.root, 'src/sw/sw.ts'),
            formats: ['iife'],
            name: 'wkServiceWorker',
            fileName: () => 'sw.js',
          },
        },
      });
      // Fixed marker for the e2e test server (e2e/support/app-server.ts), independent of the minifier format.
      appendFileSync(join(outDir, 'sw.js'), `\n//# wk-sw-version=${manifest.version}\n`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), cspMetaPlugin(), buildIdPlugin(), serviceWorkerPlugin()],
});
