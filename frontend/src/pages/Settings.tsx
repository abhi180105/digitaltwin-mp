import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Server,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Shield,
  Clock,
} from 'lucide-react';
import { useHealth, useResetTwin } from '../hooks';
import { useAppSettings, type RefreshIntervalMs } from '../app/settings';
import { API_BASE_URL } from '../services/api';
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  FilterDropdown,
  ConfirmDialog,
  useToast,
} from '../components/shared';

const REFRESH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '10000', label: 'Every 10 seconds' },
  { value: '30000', label: 'Every 30 seconds' },
  { value: '60000', label: 'Every 60 seconds' },
  { value: '0', label: 'Manual refresh only' },
];

export function Settings() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { data: health, isError: healthError, isFetching: healthFetching, refetch: refetchHealth } = useHealth();
  const resetTwin = useResetTwin();
  const { refreshInterval, setRefreshInterval } = useAppSettings();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const isHealthy = !healthError && health?.status === 'healthy';

  const handleHealthCheck = async () => {
    const result = await refetchHealth();
    if (!result.isError && result.data?.status === 'healthy') {
      notify({
        title: 'Backend Healthy',
        description: `Connected to ${result.data.service} (v${result.data.version}).`,
        tone: 'success',
      });
    } else {
      notify({
        title: 'Backend Unreachable',
        description: 'Health check did not receive a healthy response.',
        tone: 'error',
      });
    }
  };

  const handleRefreshAll = () => {
    queryClient.invalidateQueries();
    notify({
      title: 'Data Refreshed',
      description: 'Invalidated cached telemetry queries across all views.',
      tone: 'info',
    });
  };

  const handleConfirmReset = () => {
    resetTwin.mutate(undefined, {
      onSuccess: (res) => {
        setConfirmResetOpen(false);
        notify({
          title: 'Digital Twin Reset',
          description: res.message || `Restored ${res.device_count} devices to NORMAL posture.`,
          tone: 'success',
        });
      },
      onError: () => {
        setConfirmResetOpen(false);
        notify({
          title: 'Reset Failed',
          description: 'Could not reset Digital Twin state.',
          tone: 'error',
        });
      },
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Platform metadata, backend connectivity, polling configuration, and Digital Twin controls."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Application Information */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary-blue" />
              Application Information
            </CardTitle>
            <CardDescription>Platform identity and runtime service details</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3.5 py-2.5">
              <span className="text-text-secondary">Platform Name</span>
              <span className="font-medium text-text-primary">Campus Sentinel</span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3.5 py-2.5">
              <span className="text-text-secondary">Edition</span>
              <span className="font-medium text-text-primary">Digital Twin Security Platform</span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3.5 py-2.5">
              <span className="text-text-secondary">Backend Service</span>
              <span className="font-mono text-text-primary">{health?.service || 'digital-twin-api'}</span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3.5 py-2.5">
              <span className="text-text-secondary">API Version</span>
              <span className="font-mono text-text-primary">{health?.version || 'Unavailable'}</span>
            </div>
          </CardContent>
        </Card>

        {/* Backend Connection */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-4 w-4 text-primary-blue" />
              Backend Connection
            </CardTitle>
            <CardDescription>FastAPI endpoint configuration and health verification</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-3 text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3.5 py-2.5">
                <span className="text-text-secondary">API Base URL</span>
                <span className="font-mono text-text-primary truncate max-w-[260px]" title={API_BASE_URL}>
                  {API_BASE_URL}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3.5 py-2.5">
                <span className="text-text-secondary">Connection Status</span>
                {isHealthy ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-success-green">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Connected (Healthy)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-critical-red">
                    <XCircle className="h-3.5 w-3.5" />
                    Offline / Unreachable
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-text-muted">Verifies live FastAPI /health response</span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleHealthCheck}
                disabled={healthFetching}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${healthFetching ? 'animate-spin' : ''}`} />
                Run Health Check
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Data Refresh */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary-blue" />
              Data Refresh
            </CardTitle>
            <CardDescription>Configure automatic polling interval for live telemetry</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <FilterDropdown
              label="Polling Interval"
              value={String(refreshInterval)}
              onChange={(val) => {
                const ms = Number(val) as RefreshIntervalMs;
                setRefreshInterval(ms);
                notify({
                  title: 'Polling Interval Updated',
                  description: ms === 0 ? 'Switched to manual refresh only.' : `Auto-refresh set to ${ms / 1000}s.`,
                  tone: 'info',
                });
              }}
              options={REFRESH_OPTIONS}
            />
            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-xs text-text-secondary">
                Controls Overview, Topology, Events, and Alerts auto-sync cadence.
              </p>
              <Button variant="outline" size="sm" onClick={handleRefreshAll}>
                <RefreshCw className="h-3.5 w-3.5" />
                Manual Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Digital Twin Controls */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-warning-amber" />
              Digital Twin Controls
            </CardTitle>
            <CardDescription>
              Restore all Digital Twin devices to baseline NORMAL security posture
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4 text-xs">
            <p className="text-text-secondary leading-relaxed">
              Executing a reset invokes <span className="font-mono text-text-primary">POST /api/v1/twin/reset</span>, restoring every device&apos;s security state to <span className="font-mono text-success-green">NORMAL</span> and clearing elevated risk scores induced by simulations.
            </p>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-text-muted">Requires confirmation before execution</span>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirmResetOpen(true)}
                disabled={resetTwin.isPending}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {resetTwin.isPending ? 'Resetting...' : 'Reset Digital Twin'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset Digital Twin State?"
        description="All 101 devices will be restored to NORMAL security state with risk scores reset to 0.0."
        confirmLabel="Reset Twin"
        variant="destructive"
        isLoading={resetTwin.isPending}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
