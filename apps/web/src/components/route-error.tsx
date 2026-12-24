import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { ErrorState } from '@/components/states';

/** Shown inside the app shell when a page crashes. Going to another page clears it. */
export function RouteError() {
  const error = useRouteError();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl pt-10">
      <ErrorState
        error={error}
        title="Something went wrong on this page"
        onRetry={() => window.location.reload()}
      />
    </div>
  );
}
