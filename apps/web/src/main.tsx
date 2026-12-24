import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { CLERK_PUBLISHABLE_KEY } from '@/lib/env';
import { preloadPages } from './pages';
import { router } from './router';
import './styles.css';

const root = createRoot(document.getElementById('root')!);

if (CLERK_PUBLISHABLE_KEY) {
  preloadPages(window.location.pathname);
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
} else {
  root.render(
    <p role="alert" className="p-6">
      VITE_CLERK_PUBLISHABLE_KEY is missing. Set it in apps/web/.env.local (see .env.example), or in
      the build environment, and start again.
    </p>,
  );
}
