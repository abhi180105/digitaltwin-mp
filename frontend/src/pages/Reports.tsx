import { useMemo } from 'react';
import {
  Download,
  Printer,
  Server,
  ShieldAlert,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useOverview, useModelMetrics, useEvents, useAlerts } from '../hooks';
import {
  PageHeader,
  StatCard,
  ChartCard,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  SeverityBadge,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  useToast,
} from '../components/shared';
import { formatTimestamp } from '../utils/format';

export function Reports() {
  const { notify } = useToast();
  const { data: overview, isLoading, isError, refetch, isFetching } = useOverview();
  const { data: metricsData } = useModelMetrics();
  const { data: eventsData } = useEvents({ page: 1, page_size: 20 });
  const { data: alertsData } = useAlerts({ page: 1, page_size: 20 });

  const categoryChartData = useMemo(() => {
    if (!overview) return [];
    return Object.entries(overview.stats.devices_by_category)
      .map(([category, count]) => ({ category: category || 'Unassigned', count }))
      .sort((a, b) => b.count - a.count);
  }, [overview]);

  const handleExportCsv = () => {
    if (!overview) return;
    const rows: string[][] = [
      ['Section', 'Metric', 'Value'],
      ['Devices', 'Total Devices', String(overview.stats.total_devices)],
      ['Devices', 'Online Devices', String(overview.stats.online_devices)],
      ['Devices', 'Offline Devices', String(overview.stats.offline_devices)],
      ['Devices', 'Maintenance Devices', String(overview.stats.maintenance_devices)],
      ['Devices', 'Total Connections', String(overview.stats.total_connections)],
      ['Security', 'Critical Alerts', String(overview.stats.critical_alerts)],
      ['Security', 'Total Events', String(overview.stats.total_events)],
      ['Security', 'Average Risk Score', overview.stats.avg_risk_score.toFixed(4)],
      ['Security', 'High Risk Devices', String(overview.stats.high_risk_devices)],
    ];

    for (const [state, count] of Object.entries(overview.stats.security_distribution)) {
      rows.push(['Security Distribution', state, String(count)]);
    }
    for (const [zone, count] of Object.entries(overview.stats.devices_by_zone)) {
      rows.push(['Zone Devices', zone, String(count)]);
    }
    if (metricsData?.models) {
      for (const m of metricsData.models) {
        rows.push([`ML (${m.model})`, 'Accuracy', `${(m.accuracy * 100).toFixed(2)}%`]);
        rows.push([`ML (${m.model})`, 'F1 Score', `${(m.f1_score * 100).toFixed(2)}%`]);
      }
    }

    const csv = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = `campus-sentinel-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    notify({
      title: 'CSV Exported',
      description: `Downloaded ${filename} from live Digital Twin telemetry.`,
      tone: 'success',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Reports"
          subtitle="Consolidated Digital Twin network, security, event, and ML evaluation summary."
        />
        <LoadingState label="Compiling live report telemetry..." />
      </div>
    );
  }

  if (isError || !overview) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Reports"
          subtitle="Consolidated Digital Twin network, security, event, and ML evaluation summary."
          onRefresh={() => refetch()}
        />
        <ErrorState
          title="Failed to load report data"
          message="Could not retrieve summary statistics from the FastAPI backend."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const { stats, recent_simulations } = overview;
  const events = eventsData?.items || [];
  const alerts = alertsData?.items || [];
  const models = metricsData?.models || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        subtitle="Consolidated Digital Twin network, security, event, and ML evaluation summary."
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        actions={
          <div className="flex items-center gap-2 no-print">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </Button>
          </div>
        }
      />

      {/* Network Summary KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Managed Devices"
          value={stats.total_devices}
          subtext={`${stats.online_devices} online · ${stats.offline_devices} offline`}
          icon={Server}
          tone="primary"
        />
        <StatCard
          label="High-Risk Devices"
          value={stats.high_risk_devices}
          subtext={`Mean risk ${(stats.avg_risk_score * 100).toFixed(1)}%`}
          icon={ShieldAlert}
          tone={stats.high_risk_devices > 0 ? 'critical' : 'success'}
        />
        <StatCard
          label="Alerts / Events"
          value={`${alertsData?.total ?? stats.critical_alerts} / ${eventsData?.total ?? stats.total_events}`}
          subtext="Active alerts / total events"
          icon={AlertTriangle}
          tone={stats.critical_alerts > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="ML Models Loaded"
          value={models.length}
          subtext={metricsData?.available ? 'Evaluation metrics available' : 'Metrics unavailable'}
          icon={Cpu}
          tone="default"
        />
      </div>

      {/* Device Distribution & Security State Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Device Distribution by Category"
          description="Asset breakdown across campus infrastructure categories"
        >
          {categoryChartData.length === 0 ? (
            <EmptyState title="No category data" />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#29384D" vertical={false} />
                  <XAxis
                    dataKey="category"
                    interval={0}
                    tick={{ fill: '#A1AEC0', fontSize: 11 }}
                    axisLine={{ stroke: '#29384D' }}
                    tickLine={false}
                  />
                  <YAxis allowDecimals={false} tick={{ fill: '#A1AEC0', fontSize: 11 }} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: '#19263B' }}
                    contentStyle={{
                      backgroundColor: '#1E2D43',
                      borderColor: '#29384D',
                      borderRadius: '6px',
                      color: '#F1F5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Devices" fill="#4F8CFF" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <Card>
          <CardHeader>
            <CardTitle>Security State Distribution</CardTitle>
            <CardDescription>Current device counts per security state</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-panel-secondary/60 hover:bg-panel-secondary/60">
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Security State</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Devices</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Share</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(stats.security_distribution).map(([state, count]) => (
                    <TableRow key={state}>
                      <TableCell className="px-3 py-2">
                        <StatusBadge kind="security" value={state} />
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                        {count}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs text-text-secondary tabular-nums">
                        {stats.total_devices > 0 ? `${((count / stats.total_devices) * 100).toFixed(1)}%` : '0.0%'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ML Evaluation Summary */}
      <Card>
        <CardHeader>
          <CardTitle>ML Evaluation Summary</CardTitle>
          <CardDescription>
            {metricsData?.validation_methodology || 'Model performance on held-out evaluation dataset'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {models.length === 0 ? (
            <EmptyState title="No ML metrics available" description="Run model evaluation to populate metrics." />
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-panel-secondary/60 hover:bg-panel-secondary/60">
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Model</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Type</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Accuracy</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Precision</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Recall</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">F1-Score</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">FPR</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {models.map((m) => (
                    <TableRow key={m.model}>
                      <TableCell className="px-3 py-2 text-[13px] font-semibold text-text-primary">
                        {m.model}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-xs uppercase text-text-secondary">
                        {m.type}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                        {(m.accuracy * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                        {(m.precision * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                        {(m.recall * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                        {(m.f1_score * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                        {(m.false_positive_rate * 100).toFixed(2)}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Event Statistics & Simulation Records */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Event & Alert Statistics</CardTitle>
            <CardDescription>
              {alerts.length} sampled alerts · {events.length} sampled events
            </CardDescription>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <EmptyState title="No events recorded" description="No security events in the current session." className="py-6" />
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
                {events.slice(0, 10).map((ev, idx) => (
                  <div
                    key={`${ev.timestamp}-${idx}`}
                    className="flex items-start justify-between gap-3 rounded-md border border-border bg-panel-secondary/40 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={ev.severity} />
                        <span className="font-mono text-text-primary truncate">{ev.device_id}</span>
                      </div>
                      <p className="mt-1 text-text-secondary line-clamp-1">{ev.message}</p>
                    </div>
                    <span className="text-[11px] text-text-muted tabular-nums shrink-0">
                      {formatTimestamp(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Simulation Records</CardTitle>
            <CardDescription>Recent controlled simulations recorded by the backend</CardDescription>
          </CardHeader>
          <CardContent>
            {recent_simulations.length === 0 ? (
              <EmptyState
                title="No simulation records"
                description="Execute a scenario in Simulation Lab to include simulation results here."
                className="py-6"
              />
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
                {recent_simulations.map((sim, idx) => (
                  <div
                    key={`${sim.timestamp || idx}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-border bg-panel-secondary/40 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate">
                        {sim.scenario_name || sim.scenario || 'Simulation'}
                      </p>
                      <p className="font-mono text-[11px] text-text-muted">
                        Target: {sim.target_device || '—'}
                      </p>
                    </div>
                    {sim.final_device_status && (
                      <StatusBadge kind="security" value={sim.final_device_status} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
