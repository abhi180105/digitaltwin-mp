import { useState, useMemo } from 'react';
import {
  Zap,
  ShieldAlert,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Info,
  Clock,
  Radar,
  Waves,
  KeyRound,
  ShieldBan,
  Check,
} from 'lucide-react';
import {
  useScenarios,
  useDevices,
  useRunSimulation,
  useResetTwin,
  useOverview,
} from '../hooks';
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  FilterDropdown,
  StatusBadge,
  SeverityBadge,
  ConfirmDialog,
  LoadingState,
  ErrorState,
  EmptyState,
  useToast,
} from '../components/shared';
import { formatTimestamp } from '../utils/format';
import type { SimulationResult } from '../types/api';

function getScenarioIcon(id: string) {
  switch (id) {
    case 'port_scan':
      return Radar;
    case 'ddos':
      return Waves;
    case 'brute_force':
      return KeyRound;
    case 'unauthorized_access':
      return ShieldBan;
    default:
      return Zap;
  }
}

const FLOW_PRESETS = [10, 25, 50, 100];

export function SimulationLab() {
  const { notify } = useToast();
  const {
    data: scenariosData,
    isLoading: scenariosLoading,
    isError: scenariosError,
    refetch: refetchScenarios,
  } = useScenarios();
  const { data: devicesData, isLoading: devicesLoading } = useDevices({ page_size: 100 });
  const { data: overview } = useOverview();
  const runSimulation = useRunSimulation();
  const resetTwin = useResetTwin();

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [targetDeviceId, setTargetDeviceId] = useState<string>('');
  const [numFlows, setNumFlows] = useState<number>(15);
  const [confirmRunOpen, setConfirmRunOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [lastResult, setLastResult] = useState<SimulationResult | null>(null);

  const scenarios = useMemo(() => scenariosData?.scenarios ?? [], [scenariosData]);
  const devices = useMemo(() => devicesData?.items ?? [], [devicesData]);

  const activeScenario = useMemo(() => {
    if (selectedScenarioId) {
      return scenarios.find((s) => s.id === selectedScenarioId) || null;
    }
    return scenarios[0] || null;
  }, [scenarios, selectedScenarioId]);

  const effectiveScenarioId = activeScenario?.id || '';
  const effectiveTargetId = targetDeviceId || devices[0]?.device_id || '';
  const targetDevice = useMemo(
    () => devices.find((d) => d.device_id === effectiveTargetId) || null,
    [devices, effectiveTargetId]
  );

  const handleConfirmRun = () => {
    if (!effectiveScenarioId || !effectiveTargetId) return;
    runSimulation.mutate(
      {
        scenario: effectiveScenarioId,
        target_device_id: effectiveTargetId,
        num_flows: numFlows,
      },
      {
        onSuccess: (res) => {
          setLastResult(res);
          setConfirmRunOpen(false);
          notify({
            title: 'Simulation Completed',
            description: `${res.scenario_name} against ${res.target_device} resulted in ${res.final_device_status}.`,
            tone: 'success',
          });
        },
        onError: (err) => {
          setConfirmRunOpen(false);
          notify({
            title: 'Simulation Failed',
            description: err instanceof Error ? err.message : 'Backend rejected simulation request.',
            tone: 'error',
          });
        },
      }
    );
  };

  const handleConfirmReset = () => {
    resetTwin.mutate(undefined, {
      onSuccess: (res) => {
        setLastResult(null);
        setConfirmResetOpen(false);
        notify({
          title: 'Digital Twin Reset',
          description: res.message || 'All devices restored to NORMAL state.',
          tone: 'info',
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

  const recentSimulations = overview?.recent_simulations || [];

  if (scenariosLoading || devicesLoading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Simulation Lab"
          subtitle="Controlled cyberattack simulation within the virtual Digital Twin environment."
        />
        <LoadingState label="Loading simulation scenarios and target assets..." />
      </div>
    );
  }

  if (scenariosError) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Simulation Lab"
          subtitle="Controlled cyberattack simulation within the virtual Digital Twin environment."
          onRefresh={() => refetchScenarios()}
        />
        <ErrorState
          title="Failed to load simulation scenarios"
          message="Could not retrieve available scenarios from the FastAPI backend."
          onRetry={() => refetchScenarios()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Simulation Lab"
        subtitle="Controlled cyberattack simulation within the virtual Digital Twin environment."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
            disabled={resetTwin.isPending}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Digital Twin
          </Button>
        }
      />

      {/* Informational Banner */}
      <div className="flex items-center gap-3 rounded-lg border border-cyan/30 bg-cyan/10 px-4 py-3 text-[13px] text-text-primary">
        <Info className="h-4 w-4 shrink-0 text-cyan" />
        <span>
          All simulations operate inside the software-based Digital Twin environment. No real network attacks are executed.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column: Scenario Selection + Configuration */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>1. Attack Scenario</CardTitle>
              <CardDescription>Select a controlled simulation profile from the backend</CardDescription>
            </CardHeader>
            <CardContent>
              {scenarios.length === 0 ? (
                <EmptyState title="No scenarios available" description="Backend returned an empty scenario list." />
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {scenarios.map((scenario) => {
                    const isSelected = scenario.id === effectiveScenarioId;
                    const Icon = getScenarioIcon(scenario.id);
                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        onClick={() => setSelectedScenarioId(scenario.id)}
                        className={`relative rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                          isSelected
                            ? 'border-primary-blue bg-primary-blue/10'
                            : 'border-border bg-panel-secondary/40 hover:bg-panel-secondary'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                                isSelected
                                  ? 'border-primary-blue/40 bg-primary-blue/15 text-primary-blue'
                                  : 'border-border bg-panel text-text-secondary'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="text-[13px] font-semibold text-text-primary truncate">
                              {scenario.name}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-blue text-white">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-text-secondary line-clamp-2 leading-snug">
                          {scenario.description}
                        </p>
                        <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-1.5 text-[11px] font-mono text-text-muted">
                          <span>Base Risk: {(scenario.risk_base * 100).toFixed(0)}%</span>
                          <span>Confidence: {(scenario.confidence_base * 100).toFixed(0)}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>2. Target & Flow Configuration</CardTitle>
              <CardDescription>Choose target asset and synthetic traffic volume</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <FilterDropdown
                    label="Target Device"
                    value={effectiveTargetId}
                    onChange={setTargetDeviceId}
                    options={devices.map((d) => ({
                      value: d.device_id,
                      label: `${d.name} (${d.device_id}) — ${d.ip_address}`,
                    }))}
                  />
                </div>
                <div>
                  <label
                    htmlFor="sim-flow-count"
                    className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-text-secondary"
                  >
                    Synthetic Flows
                  </label>
                  <input
                    id="sim-flow-count"
                    type="number"
                    min={1}
                    max={1000}
                    value={numFlows}
                    onChange={(e) =>
                      setNumFlows(Math.min(1000, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] font-mono text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-text-muted mr-1">Flow presets:</span>
                  {FLOW_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNumFlows(preset)}
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                        numFlows === preset
                          ? 'border-primary-blue bg-primary-blue/15 text-primary-blue'
                          : 'border-border bg-panel-secondary/50 text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                {activeScenario?.traffic_pattern && (
                  <span className="text-[11px] font-mono text-text-muted">
                    Pattern: {activeScenario.traffic_pattern}
                  </span>
                )}
              </div>

              {targetDevice && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-panel-secondary/40 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-primary-blue font-semibold">{targetDevice.device_id}</span>
                    <span className="text-text-muted">·</span>
                    <span className="text-text-primary truncate">{targetDevice.zone || targetDevice.location}</span>
                    <span className="text-text-muted">·</span>
                    <span className="font-mono text-text-secondary">{targetDevice.ip_address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge kind="operational" value={targetDevice.operational_status} />
                    <StatusBadge kind="security" value={targetDevice.security_state} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
                <Button
                  onClick={() => setConfirmRunOpen(true)}
                  disabled={!effectiveScenarioId || !effectiveTargetId || runSimulation.isPending}
                >
                  <Play className="h-3.5 w-3.5" />
                  {runSimulation.isPending ? 'Running Simulation...' : 'Run Simulation'}
                </Button>
              </div>

              {runSimulation.isError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-critical-red/40 bg-critical-red/10 p-3 text-xs text-critical-red"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Backend Simulation Error</p>
                    <p className="mt-0.5 text-text-secondary">
                      {(runSimulation.error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
                        (runSimulation.error instanceof Error
                          ? runSimulation.error.message
                          : 'Backend failed to execute the simulation.')}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Execution Output & History */}
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Execution Result</CardTitle>
              <CardDescription>Live response and device state transition from backend</CardDescription>
            </CardHeader>
            <CardContent>
              {!lastResult ? (
                <EmptyState
                  icon={ShieldAlert}
                  title="No simulation executed yet"
                  description="Select a scenario and target device, then click Run Simulation to evaluate synthetic traffic against the Digital Twin."
                  className="py-8"
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-md border border-success-green/30 bg-success-green/10 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-success-green">
                      <CheckCircle2 className="h-4 w-4" />
                      {lastResult.scenario_name} completed
                    </span>
                    <span className="font-mono text-text-secondary">
                      {formatTimestamp(lastResult.timestamp)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                      <p className="text-text-muted text-[11px]">Target Device</p>
                      <p className="mt-0.5 font-mono font-semibold text-text-primary">
                        {lastResult.target_device}
                      </p>
                      <p className="font-mono text-[11px] text-text-secondary">{lastResult.target_ip}</p>
                    </div>
                    <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                      <p className="text-text-muted text-[11px]">Resulting State</p>
                      <div className="mt-1">
                        <StatusBadge kind="security" value={lastResult.final_device_status} />
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                      <p className="text-text-muted text-[11px]">Flows / Attacks Detected</p>
                      <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                        {lastResult.flows_generated} /{' '}
                        <span className="text-critical-red">{lastResult.attack_predictions}</span>
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                      <p className="text-text-muted text-[11px]">Final / Max Risk</p>
                      <p className="mt-0.5 font-mono font-semibold text-warning-amber tabular-nums">
                        {lastResult.final_risk_score.toFixed(4)} / {lastResult.max_risk_score.toFixed(4)}
                      </p>
                    </div>
                  </div>

                  {lastResult.events && lastResult.events.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        Generated Security Events ({lastResult.events.length})
                      </p>
                      <div className="space-y-2 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                        {lastResult.events.map((ev, idx) => (
                          <div
                            key={`${ev.timestamp}-${idx}`}
                            className="rounded-md border border-border bg-panel-secondary/40 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <SeverityBadge severity={ev.severity || 'warning'} />
                              <span className="font-mono text-[11px] text-text-muted">
                                {ev.event_type}
                              </span>
                            </div>
                            <p className="mt-1 text-text-primary">{ev.message}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Simulation History</CardTitle>
              <CardDescription>Recent controlled executions recorded by backend</CardDescription>
            </CardHeader>
            <CardContent>
              {recentSimulations.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No simulation history"
                  description="Executed simulations will appear here."
                  className="py-6"
                />
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
                  {recentSimulations.slice(0, 6).map((sim, idx) => (
                    <div
                      key={`${sim.timestamp || idx}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-md border border-border bg-panel-secondary/40 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-text-primary truncate">
                          {sim.scenario_name || sim.scenario || 'Simulation'}
                        </p>
                        <p className="font-mono text-[11px] text-text-muted truncate">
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

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmRunOpen}
        onOpenChange={setConfirmRunOpen}
        title="Run Controlled Simulation?"
        description={`Inject ${numFlows} synthetic "${activeScenario?.name || effectiveScenarioId}" flows toward ${targetDevice?.name || effectiveTargetId} (${effectiveTargetId}) inside the virtual Digital Twin environment.`}
        confirmLabel="Run Simulation"
        isLoading={runSimulation.isPending}
        onConfirm={handleConfirmRun}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset Digital Twin State?"
        description="All devices will be restored to NORMAL security state with risk scores reset to 0.0."
        confirmLabel="Reset Twin"
        variant="destructive"
        isLoading={resetTwin.isPending}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
