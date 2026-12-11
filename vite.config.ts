import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILES = [
  'jobs.json',
  'raw-jobs.json',
  'crawl-log.json',
] as const;

/**
 * Serves root `data/*.json` files directly during `vite dev` / `vite preview`
 * and copies them into `<outDir>/data/` during `vite build`, preserving
 * repository-root `data/` as the single source of truth.
 */
function staticDataPlugin(): Plugin {
  let config: ResolvedConfig;
  const sourceDataDir = path.resolve(__dirname, 'data');

  return {
    name: 'job-radar-static-data',
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanPath = (req.url ?? '').split('?')[0];
        const match = /^(\/soc-job-radar)?\/data\/(jobs\.json|raw-jobs\.json|crawl-log\.json)$/.exec(
          cleanPath,
        );
        if (!match) {
          next();
          return;
        }

        const filePath = path.join(sourceDataDir, match[1]);
        if (!fs.existsSync(filePath)) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: `Missing data file: ${match[1]}` }));
          return;
        }

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      if (config.command !== 'build') return;
      const targetDir = path.resolve(config.root, config.build.outDir, 'data');
      fs.mkdirSync(targetDir, { recursive: true });

      for (const fileName of DATA_FILES) {
        const src = path.join(sourceDataDir, fileName);
        const dest = path.join(targetDir, fileName);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }
    },
  };
}

export default defineConfig({
  base: '/soc-job-radar/',
  plugins: [react(), staticDataPlugin()],
});
