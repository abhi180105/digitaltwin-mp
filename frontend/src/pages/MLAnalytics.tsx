import { useState, useMemo } from 'react';
import {
  BarChart3,
  Cpu,
  Play,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useModelMetrics, useEvaluate, usePredict } from '../hooks';
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  ChartCard,
  Button,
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
import type { PredictionResponse } from '../types/api';

const SAMPLE_FLOW_JSON = JSON.stringify(
  [
    {
      destination_ip: '10.1.0.10',
      'Destination Port': 80,
      'Flow Duration': 120500,
      'Total Fwd Packets': 14,
      'Total Backward Packets': 10,
      'Flow Bytes/s': 48200,
      'Flow Packets/s': 199.17,
    },
  ],
  null,
  2
);

function formatPct(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return 'Unavailable';
  return `${(val * 100).toFixed(2)}%`;
}

export function MLAnalytics() {
  const { notify } = useToast();
  const { data: metricsData, isLoading, isError, refetch, isFetching } = useModelMetrics();
  const evaluateMutation = useEvaluate();
  const predictMutation = usePredict();

  const [flowJson, setFlowJson] = useState(SAMPLE_FLOW_JSON);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [predictionResult, setPredictionResult] = useState<PredictionResponse | null>(null);

  const models = useMemo(() => metricsData?.models ?? [], [metricsData]);

  const comparisonData = useMemo(() => {
    return models.map((m) => ({
      name: m.model,
      Accuracy: Number((m.accuracy * 100).toFixed(2)),
      Precision: Number((m.precision * 100).toFixed(2)),
      Recall: Number((m.recall * 100).toFixed(2)),
      'F1 Score': Number((m.f1_score * 100).toFixed(2)),
      FPR: Number((m.false_positive_rate * 100).toFixed(2)),
    }));
  }, [models]);

  const classDistributionData = useMemo(() => {
    const ratio = metricsData?.dataset_info?.attack_ratio;
    if (ratio === undefined || ratio === null || Number.isNaN(ratio)) return [];
    const attackPct = Number((ratio * 100).toFixed(2));
    const benignPct = Number(((1 - ratio) * 100).toFixed(2));
    return [
      { name: 'Benign', value: benignPct, color: '#22C55E' },
      { name: 'Attack', value: attackPct, color: '#EF4444' },
    ];
  }, [metricsData]);

  const handleEvaluate = () => {
    evaluateMutation.mutate(undefined, {
      onSuccess: () => {
        notify({
          title: 'Evaluation Refreshed',
          description: 'Model evaluation metrics updated from test split.',
          tone: 'success',
        });
      },
      onError: () => {
        notify({
          title: 'Evaluation Failed',
          description: 'Could not re-evaluate models on backend.',
          tone: 'error',
        });
      },
    });
  };

  const handlePredictSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setJsonError(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(flowJson);
    } catch {
      setJsonError('Invalid JSON syntax. Provide an array of flow objects.');
      return;
    }

    if (!Array.isArray(parsed) || parsed.length === 0 || typeof parsed[0] !== 'object' || parsed[0] === null) {
      setJsonError('Input must be a non-empty JSON array of flow objects.');
      return;
    }

    predictMutation.mutate(
      {
        flows: parsed as Record<string, unknown>[],
        dst_ip_col: 'destination_ip',
        pre_scaled: false,
      },
      {
        onSuccess: (res) => {
          setPredictionResult(res);
          notify({
            title: 'Inference Complete',
            description: `Evaluated ${res.total} flow(s): ${res.attack_count} attack, ${res.normal_count} normal.`,
            tone: 'info',
          });
        },
        onError: (err) => {
          notify({
            title: 'Prediction Failed',
            description: err instanceof Error ? err.message : 'Backend prediction endpoint returned an error.',
            tone: 'error',
          });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="ML Analytics"
          subtitle="Evaluation metrics, confusion matrices, and live flow inference."
        />
        <LoadingState label="Loading ML model evaluation metrics..." />
      </div>
    );
  }

  if (isError || !metricsData) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="ML Analytics"
          subtitle="Evaluation metrics, confusion matrices, and live flow inference."
          onRefresh={() => refetch()}
        />
        <ErrorState
          title="Failed to load ML metrics"
          message="Could not retrieve model evaluation data from /api/v1/models/metrics."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="ML Analytics"
        subtitle="Held-out test evaluation metrics, confusion matrices, and live flow inference."
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleEvaluate}
            disabled={evaluateMutation.isPending}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${evaluateMutation.isPending ? 'animate-spin' : ''}`} />
            {evaluateMutation.isPending ? 'Evaluating...' : 'Re-evaluate Models'}
          </Button>
        }
      />

      {/* Dataset Overview */}
      {(metricsData.dataset_info || metricsData.validation_methodology) && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Dataset</p>
            <p className="mt-1 text-sm font-semibold text-text-primary">
              {metricsData.dataset_info?.dataset || 'CICIDS2017'}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Test Samples</p>
            <p className="mt-1 text-base font-semibold font-mono tabular-nums text-text-primary">
              {metricsData.dataset_info?.test_samples !== undefined
                ? metricsData.dataset_info.test_samples.toLocaleString()
                : 'Unavailable'}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Features</p>
            <p className="mt-1 text-base font-semibold font-mono tabular-nums text-text-primary">
              {metricsData.dataset_info?.features ?? 'Unavailable'}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Evaluation Methodology
            </p>
            <p
              className="mt-1 text-xs text-text-secondary line-clamp-2"
              title={metricsData.validation_methodology || 'Held-out test split'}
            >
              {metricsData.validation_methodology || 'Held-out test split'}
            </p>
          </Card>
        </div>
      )}

      {!metricsData.available || models.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Evaluation metrics unavailable"
          description="No trained model evaluation results were returned by the backend."
        />
      ) : (
        <>
          {/* Separate Model Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {models.map((m) => {
              const cmTotal = m.confusion_matrix
                ? m.confusion_matrix.tn + m.confusion_matrix.fp + m.confusion_matrix.fn + m.confusion_matrix.tp
                : 0;
              return (
                <Card key={m.model}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Cpu className="h-4 w-4 text-primary-blue" />
                        {m.model}
                      </CardTitle>
                      <CardDescription className="mt-1 uppercase tracking-wider text-[11px]">
                        {m.type === 'supervised' ? 'Supervised Classifier' : 'Unsupervised Anomaly Detection'}
                      </CardDescription>
                    </div>
                    <span className="rounded border border-success-green/30 bg-success-green/10 px-2 py-0.5 text-[11px] font-medium text-success-green">
                      Active Artifact
                    </span>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                        <p className="text-text-muted text-[11px]">Accuracy</p>
                        <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                          {formatPct(m.accuracy)}
                        </p>
                      </div>
                      <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                        <p className="text-text-muted text-[11px]">Precision</p>
                        <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                          {formatPct(m.precision)}
                        </p>
                      </div>
                      <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                        <p className="text-text-muted text-[11px]">Recall</p>
                        <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                          {formatPct(m.recall)}
                        </p>
                      </div>
                      <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                        <p className="text-text-muted text-[11px]">F1-Score</p>
                        <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                          {formatPct(m.f1_score)}
                        </p>
                      </div>
                      <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                        <p className="text-text-muted text-[11px]">False Positive Rate</p>
                        <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                          {formatPct(m.false_positive_rate)}
                        </p>
                      </div>
                      <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                        <p className="text-text-muted text-[11px]">ROC-AUC</p>
                        <p className="mt-0.5 font-mono font-semibold text-text-primary tabular-nums">
                          {m.roc_auc !== null && m.roc_auc !== undefined
                            ? m.roc_auc.toFixed(4)
                            : 'Unavailable'}
                        </p>
                      </div>
                    </div>

                    {/* Confusion Matrix Heatmap Grid */}
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        Confusion Matrix {cmTotal > 0 ? `(${cmTotal.toLocaleString()} samples)` : ''}
                      </p>
                      {m.confusion_matrix ? (
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-md border border-success-green/30 bg-success-green/10 p-2.5">
                            <span className="text-[11px] text-text-secondary">True Negative (TN)</span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-success-green tabular-nums">
                              {m.confusion_matrix.tn.toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-md border border-warning-amber/30 bg-warning-amber/10 p-2.5">
                            <span className="text-[11px] text-text-secondary">False Positive (FP)</span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-warning-amber tabular-nums">
                              {m.confusion_matrix.fp.toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-md border border-orange/30 bg-orange/10 p-2.5">
                            <span className="text-[11px] text-text-secondary">False Negative (FN)</span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-orange tabular-nums">
                              {m.confusion_matrix.fn.toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-md border border-primary-blue/30 bg-primary-blue/10 p-2.5">
                            <span className="text-[11px] text-text-secondary">True Positive (TP)</span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-primary-blue tabular-nums">
                              {m.confusion_matrix.tp.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-text-muted">Confusion matrix unavailable for this model.</p>
                      )}
                    </div>

                    {m.note && <p className="text-[11px] text-text-muted italic">{m.note}</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Model Comparison & Class Distribution Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <ChartCard
              title="Model Performance Comparison (%)"
              description="Held-out test set metrics across active models"
              className={classDistributionData.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#29384D" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#A1AEC0', fontSize: 12 }} axisLine={{ stroke: '#29384D' }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#A1AEC0', fontSize: 11 }} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: '#19263B' }}
                      contentStyle={{
                        backgroundColor: '#1E2D43',
                        borderColor: '#29384D',
                        borderRadius: '6px',
                        color: '#F1F5F9',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value ?? 0}%`]}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#A1AEC0' }} />
                    <Bar dataKey="Accuracy" fill="#4F8CFF" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="Precision" fill="#22C55E" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="Recall" fill="#38BDF8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="F1 Score" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {classDistributionData.length > 0 && (
              <ChartCard
                title="Test Set Class Distribution"
                description="Benign vs. attack flow proportion"
                className="lg:col-span-4"
              >
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={classDistributionData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={66}
                        paddingAngle={2}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {classDistributionData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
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
                        formatter={(value) => [`${value ?? 0}%`]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-4 text-xs mt-2">
                  {classDistributionData.map((item) => (
                    <span key={item.name} className="inline-flex items-center gap-1.5 text-text-secondary">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}: <strong className="font-mono text-text-primary">{item.value}%</strong>
                    </span>
                  ))}
                </div>
              </ChartCard>
            )}
          </div>
        </>
      )}

      {/* Live Flow Prediction Interface */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle>Live Flow Prediction</CardTitle>
            <CardDescription>
              Submit network flow feature payloads to POST /api/v1/models/predict
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setFlowJson(SAMPLE_FLOW_JSON);
              setJsonError(null);
            }}
          >
            Load Sample Flow
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handlePredictSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="flow-json-input"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-text-secondary"
              >
                Flow Feature Payload (JSON Array)
              </label>
              <textarea
                id="flow-json-input"
                rows={7}
                value={flowJson}
                onChange={(e) => setFlowJson(e.target.value)}
                className="w-full rounded-md border border-border bg-background p-3 font-mono text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                spellCheck={false}
              />
            </div>

            {jsonError && (
              <p role="alert" className="text-xs text-critical-red">
                {jsonError}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={predictMutation.isPending}>
                <Play className="h-3.5 w-3.5" />
                {predictMutation.isPending ? 'Predicting...' : 'Run Prediction'}
              </Button>
            </div>
          </form>

          {predictMutation.isError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-critical-red/40 bg-critical-red/10 p-3 text-xs text-critical-red"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                {(predictMutation.error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
                  (predictMutation.error instanceof Error
                    ? predictMutation.error.message
                    : 'Prediction request failed.')}
              </span>
            </div>
          )}

          {predictionResult && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-success-green">
                  <CheckCircle2 className="h-4 w-4" />
                  Processed {predictionResult.total} flow(s)
                </span>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-success-green">Normal: {predictionResult.normal_count}</span>
                  <span className="text-critical-red">Attack: {predictionResult.attack_count}</span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-panel-secondary/60">
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Flow #</TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Destination IP</TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Device ID</TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Prediction</TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Risk Score</TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider text-right">Confidence</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {predictionResult.predictions.map((p) => (
                      <TableRow key={p.flow_index}>
                        <TableCell className="px-3 py-2 font-mono text-xs">{p.flow_index}</TableCell>
                        <TableCell className="px-3 py-2 font-mono text-xs">{p.destination_ip}</TableCell>
                        <TableCell className="px-3 py-2 font-mono text-xs text-primary-blue">
                          {p.device_id || 'Unmapped'}
                        </TableCell>
                        <TableCell className="px-3 py-2">
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                              p.prediction === 'ATTACK'
                                ? 'border-critical-red/35 bg-critical-red/15 text-critical-red'
                                : 'border-success-green/35 bg-success-green/15 text-success-green'
                            }`}
                          >
                            {p.prediction}
                          </span>
                        </TableCell>
                        <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                          {p.risk_score.toFixed(4)}
                        </TableCell>
                        <TableCell className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                          {(p.confidence * 100).toFixed(2)}%
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
