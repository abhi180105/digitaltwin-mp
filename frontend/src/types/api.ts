export type OperationalStatus = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE';
export type SecurityState = 'NORMAL' | 'WARNING' | 'SUSPICIOUS' | 'UNDER_ATTACK' | 'COMPROMISED' | 'OFFLINE';

export interface Device {
  device_id: string;
  name: string;
  device_type: string;
  ip_address: string;
  mac_address: string;
  location: string;
  department: string;
  vlan: string;
  subnet: string;
  category: string;
  zone: string;
  operating_system: string;
  firmware_version: string;
  operational_status: OperationalStatus;
  security_state: SecurityState;
  status: SecurityState;
  risk_score: number;
  last_seen: string | null;
  metadata: Record<string, unknown>;
  connected_devices?: string[];
  recent_events?: Event[];
}

export interface DeviceListResponse {
  items: Device[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DeviceFilterParams {
  search?: string;
  category?: string;
  device_type?: string;
  zone?: string;
  operational_status?: string;
  security_state?: string;
  vlan?: string;
  sort_by?: string;
  sort_order?: string;
  page?: number;
  page_size?: number;
}

export interface Event {
  timestamp: string;
  device_id: string;
  device_name: string;
  location: string;
  event_type: 'state_change' | 'anomaly' | 'simulation' | 'reset' | 'risk_update';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  previous_status?: string;
  new_status?: string;
  risk_score?: number;
  prediction?: string;
  confidence?: number;
  source_ip?: string;
  reason?: string;
}

export interface EventListResponse {
  items: Event[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface EventFilterParams {
  event_type?: string;
  severity?: string;
  device_id?: string;
  start_time?: string;
  end_time?: string;
  sort_by?: string;
  sort_order?: string;
  page?: number;
  page_size?: number;
}

export interface AlertFilterParams {
  severity?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface TopologyNodeData {
  name: string;
  device_type: string;
  category: string;
  zone: string;
  ip_address: string;
  operational_status: string;
  security_state: string;
  risk_score: number;
  [key: string]: unknown;
}

export interface TopologyNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: TopologyNodeData;
}

export interface TopologyEdge {
  id: string;
  source: string;
  target: string;
}

export interface TopologyResponse {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  metadata: {
    device_count: number;
    connection_count: number;
  };
}

export interface ZoneSummary {
  zone: string;
  device_count: number;
  categories: Record<string, number>;
  operational_distribution: Record<string, number>;
  security_distribution: Record<string, number>;
  avg_risk_score: number;
}

export interface DeviceTypeSummary {
  device_type: string;
  count: number;
  zones: Record<string, number>;
}

export interface OverviewStats {
  total_devices: number;
  online_devices: number;
  offline_devices: number;
  maintenance_devices: number;
  devices_by_category: Record<string, number>;
  devices_by_zone: Record<string, number>;
  security_distribution: Record<string, number>;
  total_connections: number;
  total_events: number;
  critical_alerts: number;
  avg_risk_score: number;
  high_risk_devices: number;
}

export interface OverviewSimulationEntry {
  timestamp?: string;
  scenario?: string;
  scenario_name?: string;
  target_device?: string;
  final_device_status?: string;
  avg_risk_score?: number;
  [key: string]: unknown;
}

export interface OverviewResponse {
  stats: OverviewStats;
  recent_events: Event[];
  recent_simulations: OverviewSimulationEntry[];
  zone_risk_distribution: Record<string, number>;
}

export interface SimulationScenario {
  id: string;
  name: string;
  description: string;
  risk_base: number;
  confidence_base: number;
  traffic_pattern: string;
}

export interface ScenariosResponse {
  scenarios: SimulationScenario[];
}

export interface SimulationRequest {
  scenario: string;
  target_device_id: string;
  num_flows?: number;
}

export interface SimulationResult {
  scenario: string;
  scenario_name: string;
  target_device: string;
  target_ip: string;
  flows_generated: number;
  attack_predictions: number;
  normal_predictions: number;
  avg_risk_score: number;
  max_risk_score: number;
  final_device_status: string;
  final_risk_score: number;
  timestamp: string;
  events: Event[];
}

export interface ConfusionMatrix {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export interface ModelMetrics {
  model: string;
  type: 'supervised' | 'unsupervised' | string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  false_positive_rate: number;
  roc_auc?: number | null;
  confusion_matrix?: ConfusionMatrix | null;
  note?: string | null;
}

export interface ModelMetricsResponse {
  models: ModelMetrics[];
  dataset_info: {
    test_samples?: number;
    features?: number;
    attack_ratio?: number;
    dataset?: string;
    [key: string]: unknown;
  } | null;
  validation_methodology?: string | null;
  available: boolean;
}

export interface PredictionRequest {
  flows: Record<string, unknown>[];
  dst_ip_col?: string;
  pre_scaled?: boolean;
}

export interface PredictionResponse {
  predictions: Array<{
    flow_index: number;
    destination_ip: string;
    prediction: string;
    risk_score: number;
    confidence: number;
    device_id: string | null;
  }>;
  total: number;
  attack_count: number;
  normal_count: number;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface ResetResponse {
  success: boolean;
  message: string;
  device_count: number;
  connection_count: number;
}
