import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import type { handleRoute } from './worker/index.ts';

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

/** Without the key the site builds fine but nobody can sign in, so stop before it can be deployed. */
function requireClerkKey(): Plugin {
  return {
    name: 'mm-require-clerk-key',
    apply: 'build',
    configResolved({ env }: ResolvedConfig) {
      if (!env.VITE_CLERK_PUBLISHABLE_KEY) {
        throw new Error('VITE_CLERK_PUBLISHABLE_KEY is missing. See apps/web/.env.example.');
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), workerRoutes(), requireClerkKey()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Libraries every page needs, apart from our code: a deploy that only changes the app
        // leaves this file in the browser's cache.
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler|@clerk|@tanstack|tailwind-merge|sonner)[\\/]/,
            },
          ],
        },
      },
    },
  },
  // The API's CORS list and Clerk both know the app at this address.
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
});
