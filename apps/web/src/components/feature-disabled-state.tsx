import { Link } from 'react-router';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';

export function FeatureDisabledState({
  featureName,
  description,
}: {
  featureName: string;
  description: string;
}) {
  return (
    <EmptyState
      icon="settings"
      title={`${featureName} is turned off`}
      description={`You turned off ${featureName} in Settings. ${description}`}
      action={
        <Button variant="secondary" asChild>
          <Link to="/settings">Open Settings</Link>
        </Button>
      }
    />
  );
}
