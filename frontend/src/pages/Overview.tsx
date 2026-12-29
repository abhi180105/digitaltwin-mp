import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Server,
  Wifi,
  AlertTriangle,
  ShieldAlert,
  Activity,
  Network,
  Zap,
  ArrowRight,
  ShieldCheck,
  GitFork,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { useOverview, useZones } from '../hooks';
import {
  PageHeader,
  StatCard,
  ChartCard,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  SeverityBadge,
  StatusBadge,
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../components/shared';
import { formatRelativeTime, formatTimestamp } from '../utils/format';

const SECURITY_ORDER = ['NORMAL', 'WARNING', 'SUSPICIOUS', 'UNDER_ATTACK', 'COMPROMISED', 'OFFLINE'];

const SECURITY_COLORS: Record<string, string> = {
  NORMAL: '#22C55E',
  WARNING: '#F59E0B',
  SUSPICIOUS: '#F97316',
  UNDER_ATTACK: '#EF4444',
  COMPROMISED: '#991B1B',
  OFFLINE: '#748399',
};

const OPERATIONAL_COLORS: Record<string, string> = {
  Online: '#22C55E',
  Offline: '#748399',
  Maintenance: '#F59E0B',
};

export function Overview() {
  const navigate = useNavigate();
  const { data: overview, isLoading, isError, refetch, isFetching, dataUpdatedAt } = useOverview();
  const { data: zones } = useZones();

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  const securityData = useMemo(() => {
    if (!overview) return [];
    return SECURITY_ORDER.map((state) => ({
      name: state.replace(/_/g, ' '),
      key: state,
      count: overview.stats.security_distribution[state] || 0,
      color: SECURITY_COLORS[state] || '#4F8CFF',
    }));
  }, [overview]);

  const operationalData = useMemo(() => {
    if (!overview) return [];
    return [
      { name: 'Online', value: overview.stats.online_devices, color: OPERATIONAL_COLORS.Online },
      { name: 'Offline', value: overview.stats.offline_devices, color: OPERATIONAL_COLORS.Offline },
      { name: 'Maintenance', value: overview.stats.maintenance_devices, color: OPERATIONAL_COLORS.Maintenance },
    ];
  }, [overview]);

  const zoneChartData = useMemo(() => {
    if (zones && zones.length > 0) {
      return [...zones]
        .sort((a, b) => b.device_count - a.device_count)
        .map((z) => ({
          zone: z.zone,
          devices: z.device_count,
          avgRisk: Number((z.avg_risk_score * 100).toFixed(1)),
        }));
    }
    if (!overview) return [];
    return Object.entries(overview.stats.devices_by_zone)
      .map(([zone, devices]) => ({
        zone,
        devices,
        avgRisk: Number(((overview.zone_risk_distribution?.[zone] || 0) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.devices - a.devices);
  }, [zones, overview]);

  const categoryChartData = useMemo(() => {
    if (!overview) return [];
    return Object.entries(overview.stats.devices_by_category)
      .map(([category, count]) => ({ category: category || 'Unassigned', count }))
      .sort((a, b) => b.count - a.count);
  }, [overview]);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Security Overview"
          subtitle="Institutional network security and Digital Twin monitoring"
        />
        <LoadingState label="Loading Digital Twin security telemetry..." />
      </div>
    );
  }

  if (isError || !overview) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Security Overview"
          subtitle="Institutional network security and Digital Twin monitoring"
          onRefresh={() => refetch()}
        />
        <ErrorState
          title="Failed to load security overview"
          message="Could not retrieve Digital Twin metrics from the FastAPI backend."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const { stats, recent_events } = overview;
  const underAttackCount =
    (stats.security_distribution.UNDER_ATTACK || 0) +
    (stats.security_distribution.COMPROMISED || 0);
  const normalCount = stats.security_distribution.NORMAL || 0;
  const healthPct = stats.total_devices > 0
    ? Math.round((normalCount / stats.total_devices) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Security Overview"
        subtitle="Institutional network security and Digital Twin monitoring."
        lastUpdated={lastUpdated}
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/topology')}>
              <Network className="h-3.5 w-3.5" />
              <span>Topology</span>
            </Button>
            <Button size="sm" onClick={() => navigate('/simulations')}>
              <Zap className="h-3.5 w-3.5" />
              <span>Simulation Lab</span>
            </Button>
          </div>
        }
      />

      {/* Five Compact KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Devices"
          value={stats.total_devices}
          subtext={`${stats.total_connections} bidirectional links`}
          icon={Server}
          tone="primary"
        />
        <StatCard
          label="Online Devices"
          value={stats.online_devices}
          subtext={`${stats.offline_devices} offline · ${stats.maintenance_devices} maint.`}
          icon={Wifi}
          tone="success"
        />
        <StatCard
          label="Active Alerts"
          value={stats.critical_alerts}
          subtext={`${stats.total_events} recorded events`}
          icon={AlertTriangle}
          tone={stats.critical_alerts > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Under Attack"
          value={underAttackCount}
          subtext={`${stats.high_risk_devices} high-risk assets`}
          icon={ShieldAlert}
          tone={underAttackCount > 0 ? 'critical' : 'default'}
        />
        <StatCard
          label="Network Health"
          value={`${healthPct}%`}
          subtext={`Mean risk ${(stats.avg_risk_score * 100).toFixed(1)}%`}
          icon={Activity}
          tone={healthPct >= 90 ? 'success' : healthPct >= 70 ? 'warning' : 'critical'}
        />
      </div>

      {/* Main Analytics: Security State Distribution (Left) + Operational Status (Right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Security State Distribution"
          description="Threat posture classification across managed campus assets"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
            <div className="sm:col-span-6 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={securityData.filter((d) => d.count > 0)}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {securityData
                      .filter((d) => d.count > 0)
                      .map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1E2D43',
                      borderColor: '#29384D',
                      borderRadius: '6px',
                      color: '#F1F5F9',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="sm:col-span-6 space-y-2">
              {securityData.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3 py-1.5 text-xs"
                >
                  <span className="flex items-center gap-2 text-text-secondary">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="capitalize">{item.name.toLowerCase()}</span>
                  </span>
                  <span className="font-mono font-semibold text-text-primary tabular-nums">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Operational Status"
          description="Infrastructure availability independent of security posture"
        >
          <div className="space-y-4 pt-1">
            {operationalData.map((item) => {
              const pct = stats.total_devices > 0 ? Math.round((item.value / stats.total_devices) * 100) : 0;
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-text-primary">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-mono text-text-secondary tabular-nums">
                      <strong className="text-text-primary">{item.value}</strong> / {stats.total_devices} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-background overflow-hidden border border-border/60">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-border pt-4 text-xs">
              <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                <p className="text-[11px] text-text-muted uppercase tracking-wider">Connections</p>
                <p className="mt-1 font-mono text-base font-semibold text-text-primary tabular-nums">
                  {stats.total_connections}
                </p>
              </div>
              <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                <p className="text-[11px] text-text-muted uppercase tracking-wider">High Risk</p>
                <p className="mt-1 font-mono text-base font-semibold text-text-primary tabular-nums">
                  {stats.high_risk_devices}
                </p>
              </div>
              <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                <p className="text-[11px] text-text-muted uppercase tracking-wider">Mean Risk</p>
                <p className="mt-1 font-mono text-base font-semibold text-text-primary tabular-nums">
                  {stats.avg_risk_score.toFixed(3)}
                </p>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Network Overview: Devices by Zone + Devices by Category + Connectivity Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          title="Devices by Zone"
          description="Asset footprint across campus segments"
          className="lg:col-span-5"
        >
          {zoneChartData.length === 0 ? (
            <EmptyState title="No zone data" />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={zoneChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#29384D" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#A1AEC0', fontSize: 11 }}
                    axisLine={{ stroke: '#29384D' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="zone"
                    width={140}
                    interval={0}
                    tick={{ fill: '#F1F5F9', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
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
                  <Bar dataKey="devices" name="Devices" fill="#4F8CFF" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Devices by Category"
          description="Distribution by infrastructure role"
          className="lg:col-span-4"
        >
          {categoryChartData.length === 0 ? (
            <EmptyState title="No category data" />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#29384D" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#A1AEC0', fontSize: 11 }}
                    axisLine={{ stroke: '#29384D' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={92}
                    interval={0}
                    tick={{ fill: '#F1F5F9', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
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
                  <Bar dataKey="count" name="Assets" fill="#38BDF8" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <Card className="lg:col-span-3 flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitFork className="h-4 w-4 text-primary-blue" />
              Connectivity Summary
            </CardTitle>
            <CardDescription>Digital Twin graph telemetry</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between space-y-3 text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3 py-2">
                <span className="text-text-secondary">Campus Zones</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">
                  {Object.keys(stats.devices_by_zone).length}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3 py-2">
                <span className="text-text-secondary">Network Links</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">
                  {stats.total_connections}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3 py-2">
                <span className="text-text-secondary">Asset Categories</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">
                  {Object.keys(stats.devices_by_category).length}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-panel-secondary/50 px-3 py-2">
                <span className="text-text-secondary">Total Events</span>
                <span className="font-mono font-semibold text-text-primary tabular-nums">
                  {stats.total_events}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => navigate('/topology')}>
                Topology
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/devices')}>
                Inventory
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Security Activity Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>Recent Security Activity</CardTitle>
            <CardDescription>Latest events recorded by the Digital Twin state manager</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/threats')}>
            View all events
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          {recent_events.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No security events recorded"
              description="The monitored campus network is currently at baseline posture. Execute a scenario in Simulation Lab to generate telemetry events."
              action={
                <Button variant="outline" size="sm" onClick={() => navigate('/simulations')}>
                  Open Simulation Lab
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-panel-secondary/60 hover:bg-panel-secondary/60">
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Severity</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Event</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Device</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Timestamp</TableHead>
                    <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent_events.slice(0, 8).map((ev, idx) => (
                    <TableRow key={`${ev.timestamp}-${ev.device_id}-${idx}`}>
                      <TableCell className="px-3 py-2.5 whitespace-nowrap">
                        <SeverityBadge severity={ev.severity} />
                      </TableCell>
                      <TableCell className="px-3 py-2.5 text-[13px] text-text-primary max-w-md truncate">
                        {ev.message}
                      </TableCell>
                      <TableCell className="px-3 py-2.5 whitespace-nowrap">
                        <span className="text-[13px] font-medium text-text-primary">{ev.device_name}</span>{' '}
                        <span className="font-mono text-xs text-primary-blue">({ev.device_id})</span>
                      </TableCell>
                      <TableCell
                        className="px-3 py-2.5 text-xs text-text-secondary tabular-nums whitespace-nowrap"
                        title={formatTimestamp(ev.timestamp)}
                      >
                        {formatRelativeTime(ev.timestamp)}
                      </TableCell>
                      <TableCell className="px-3 py-2.5 whitespace-nowrap">
                        {ev.new_status ? (
                          <StatusBadge kind="security" value={ev.new_status} />
                        ) : (
                          <span className="text-xs uppercase text-text-muted">
                            {ev.event_type.replace(/_/g, ' ')}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
