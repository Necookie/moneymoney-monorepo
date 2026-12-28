import type { Alert as AlertDto } from '@mm/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { FeatureGate } from '@/components/FeatureDisabled';
import {
  Banner,
  Card,
  Chip,
  EmptyState,
  ErrorCard,
  Row,
  Segmented,
  Skeleton,
  SmallButton,
  Text,
} from '@/components/ui';
import { useCachedQuery } from '@/hooks/useCachedQuery';
import { errorMessage, getApi } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { colors } from '@/lib/theme';

const SEVERITY = {
  critical: { label: 'Critical', tone: 'negative', color: colors.negative },
  warning: { label: 'Warning', tone: 'warning', color: colors.warning },
  info: { label: 'Info', tone: 'muted', color: colors.info },
} as const;

const ORDER = { critical: 0, warning: 1, info: 2 } as const;

function AlertCard({
  alert,
  onDismiss,
  dismissing,
}: {
  alert: AlertDto;
  onDismiss?: () => void;
  dismissing: boolean;
}) {
  const s = SEVERITY[alert.severity];
  return (
    <Card className="gap-2">
      <Row className="gap-2">
        <Icon
          name={alert.severity === 'info' ? 'info' : 'triangle-alert'}
          size={18}
          color={s.color}
        />
        <Text weight="semibold" className="flex-1">
          {alert.title}
        </Text>
        <Chip label={s.label} tone={s.tone} />
      </Row>
      <Text className="text-sm text-ink-soft">{alert.reason}</Text>
      {alert.amount !== null || alert.affectedDate ? (
        <Text tabular className="text-sm text-muted">
          {[
            alert.amount !== null ? formatMoney(alert.amount) : null,
            alert.affectedDate ? formatDate(alert.affectedDate) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      ) : null}
      <Text className="text-sm">
        <Text weight="semibold" className="text-sm">
          Try this:{' '}
        </Text>
        {alert.suggestion}
      </Text>
      {onDismiss ? (
        <View className="-mb-2 -mt-1 self-start">
          <SmallButton label="Dismiss" disabled={dismissing} onPress={onDismiss} />
        </View>
      ) : null}
    </Card>
  );
}

export default function InsightsScreen() {
  return (
    <FeatureGate
      feature="insights"
      title="Insights"
      featureName="Insights"
      description="Turn on Insights in Settings to view automated spending pace alerts and financial warnings."
    >
      <InsightsContent />
    </FeatureGate>
  );
}

const HEALTH_LABEL = {
  strong: 'Strong',
  stable: 'Stable',
  watch: 'Watch',
  at_risk: 'At risk',
} as const;

function HealthPanel() {
  const dashboard = useCachedQuery(['dashboard'], () => getApi().dashboard());
  const health = dashboard.data?.data.health;
  if (!health) return null;
  const atRisk = health.label === 'at_risk';
  return (
    <Card soft className="flex-row items-center justify-between py-3">
      <Text weight="medium">Financial health</Text>
      <Text weight="semibold" tabular className={atRisk ? 'text-negative' : 'text-ink'}>
        {HEALTH_LABEL[health.label]}, {health.score} of 100
      </Text>
    </Card>
  );
}

function InsightsContent() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<'active' | 'dismissed'>('active');
  const alerts = useCachedQuery(['alerts', status], () => getApi().alerts.list(status));

  const dismiss = useMutation({
    mutationFn: (id: string) => getApi().alerts.dismiss(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['alerts'] });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
  const list = [...(alerts.data?.data ?? [])].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

  return (
    <Screen
      title="Insights"
      close
      refreshing={alerts.isRefetching}
      onRefresh={() => alerts.refetch()}
    >
      <HealthPanel />
      <Segmented
        options={[
          { value: 'active', label: 'Active' },
          { value: 'dismissed', label: 'Dismissed' },
        ]}
        value={status}
        onChange={setStatus}
      />
      {alerts.data?.fromCache ? (
        <Banner tone="neutral" icon="offline" title="Offline, showing the last saved warnings" />
      ) : null}
      {alerts.isError && !alerts.data ? (
        <ErrorCard message={errorMessage(alerts.error)} onRetry={() => alerts.refetch()} />
      ) : null}
      {dismiss.error ? (
        <Text className="text-sm text-negative">{errorMessage(dismiss.error)}</Text>
      ) : null}
      {alerts.isLoading ? <Skeleton className="h-32 w-full" /> : null}
      {alerts.data && list.length === 0 ? (
        <EmptyState
          icon="shield-check"
          title={status === 'active' ? 'All clear' : 'Nothing dismissed'}
          body={
            status === 'active'
              ? 'No warnings about your budgets, buffer or upcoming bills.'
              : undefined
          }
        />
      ) : null}
      {list.map((a) => (
        <AlertCard
          key={a.id}
          alert={a}
          dismissing={dismiss.isPending && dismiss.variables === a.id}
          onDismiss={status === 'active' ? () => dismiss.mutate(a.id) : undefined}
        />
      ))}
    </Screen>
  );
}
