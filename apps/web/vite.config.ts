import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import type { handleRoute } from './worker/index';

/**
 * Serves the Worker's own routes (`worker/index.ts`) from `vite dev`, in Node. This keeps the
 * local Workers runtime out of day-to-day development; `pnpm preview` uses the real one.
 */
function workerRoutes(): Plugin {
  return {
    name: 'mm-worker-routes',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const worker = (await server.ssrLoadModule('/worker/index.ts')) as {
            handleRoute: typeof handleRoute;
          };
          const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
          const response = await worker.handleRoute(
            new Request(url, { method: req.method }),
            process.env,
          );
          if (!response) return next();
          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), workerRoutes()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // The API's CORS list and Clerk both know the app at this address.
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
});
