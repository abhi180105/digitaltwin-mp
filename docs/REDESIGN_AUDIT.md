# REDESIGN AUDIT DOCUMENT

## 1. CURRENT ARCHITECTURE OVERVIEW

```
digitaltwin-mp/
├── digital_twin/          # Core Digital Twin Engine
│   ├── devices.py         # Device dataclass + state machine (5 states)
│   ├── topology.py        # NetworkX DiGraph (26 devices, 5 zones)
│   ├── state.py           # DigitalTwinStateManager + risk scoring
│   ├── network.py         # Matplotlib visualization + CLI
│   ├── demo.py            # 4 attack simulations
│   └── interactive_topology.py  # Plotly interactive viz
├── ml/                    # Machine Learning Pipeline
│   ├── preprocess.py      # CICIDS2017 preprocessing (no leakage)
│   ├── train.py           # RF (99.91% acc) + Isolation Forest
│   ├── predict.py         # FlowPredictor → Digital Twin integration
│   ├── evaluate.py        # Metrics + confusion matrices + ROC
│   ├── cross_day_validation.py   # Day-to-day generalization
---

## 2. EXISTING FUNCTIONALITY INVENTORY

### Digital Twin Core (`digital_twin/`)
| Module | Key Classes/Functions | Status |
|--------|----------------------|--------|
| `devices.py` | `Device` dataclass, `VALID_STATUSES`, `STATE_TRANSITIONS`, `transition_to()`, `update_risk_score()`, `reset()` | ✅ Complete |
| `topology.py` | `CampusTopology`, `DEFAULT_DEVICES` (26), `DEFAULT_EDGES`, `create_campus_topology()` | ✅ Complete |
| `state.py` | `DigitalTwinStateManager`, `risk_to_status()`, `record_anomaly()`, `update_risk_score(auto_transition)` | ✅ Complete |
| `network.py` | `visualize_topology()`, `FIXED_POSITIONS`, `TYPE_COLORS`, `TYPE_SHAPES`, `STATUS_BORDER`, `main()` | ✅ Complete |
| `demo.py` | `ATTACK_SCENARIOS` (4), `run_attack_demo()`, synthetic telemetry generation, CLI | ✅ Complete |
| `interactive_topology.py` | `create_interactive_topology()`, `create_mini_topology()`, `get_node_info()` (Plotly) | ✅ Complete |

### ML Pipeline (`ml/`)
| Module | Key Functions | Status |
|--------|--------------|--------|
| `preprocess.py` | `load_raw_dataset()`, `preprocess()`, `save_processed()`, `load_processed()` | ✅ Complete |
| `train.py` | `train_random_forest()`, `train_isolation_forest()`, `main()` | ✅ Complete |
| `predict.py` | `FlowPredictor`, `predict_flow()`, `predict_batch()`, `add_demo_ips()`, `demo_predict()` | ✅ Complete |
| `evaluate.py` | `evaluate_model()`, confusion matrices, ROC curves, JSON output | ✅ Complete |
| `cross_day_validation.py` | `discover_day_files()`, `run_all_experiments()`, day-to-day generalization | ✅ Complete |
| `multi_day_validation.py` | Multi-day training experiments (3 configs), held-out-day testing | ✅ Complete |

### Dashboard (`dashboard/app.py`)
**6 Pages:**
1. **Network Topology** - Interactive Plotly graph with real-time status
2. **Device Inventory** - Filterable table with search, zone/type filters
3. **Anomaly Events** - Live event log with predictions and timestamps
4. **Model Performance** - Confusion matrices, ROC curves, metrics
---

## 3. EXISTING DATA MODELS

### Device Dataclass (`digital_twin/devices.py`)
```python
@dataclass
class Device:
    device_id: str
    name: str
    device_type: str      # 9 types: External, Security, Router, Switch, Server, IoT, Endpoint, AccessPoint, Monitoring
    ip_address: str
    mac_address: str
    location: str         # Zone: External, Server Room, Academic Block, Admin Block, Hostel Block
    department: str
    vlan: str
    status: str = "NORMAL"  # 5 states: NORMAL, WARNING, SUSPICIOUS, UNDER_ATTACK, OFFLINE
    risk_score: float = 0.0
    last_seen: Optional[datetime] = None
    _event_log: list[dict] = field(default_factory=list)
```

### State Transitions (Validated)
```
NORMAL       → WARNING, SUSPICIOUS, OFFLINE
WARNING      → NORMAL, SUSPICIOUS, UNDER_ATTACK, OFFLINE
SUSPICIOUS   → NORMAL, WARNING, UNDER_ATTACK, OFFLINE
UNDER_ATTACK → SUSPICIOUS, WARNING, NORMAL, OFFLINE
OFFLINE      → NORMAL
```

### Risk Thresholds (`digital_twin/state.py`)
```python
RISK_THRESHOLDS = {
    "NORMAL":       (0.00, 0.30),
    "WARNING":      (0.30, 0.60),
    "SUSPICIOUS":   (0.60, 0.80),
    "UNDER_ATTACK": (0.80, 1.01),
}
```

### Topology: 26 Devices Across 5 Zones
| Zone | Devices | Examples |
|------|---------|----------|
| External | 1 | Internet Gateway (EXT-01) |
| Security | 2 | Firewall (FW-01), IDS (IDS-01) |
| Core | 1 | Core Router (RTR-01) |
| Server Room | 5 | LMS, Web, DB, Auth, File servers |
| Academic Block | 7 | Switch, Faculty PCs, Student PC, CCTV, RFID, AP |
| Admin Block | 4 | Switch, Admin PC, Admin Server, Access Control |
---

## 6. POTENTIAL BREAKING CHANGES

| Area | Risk | Mitigation |
|------|------|------------|
| Device model extension | Adding fields may break `from_dict`/`to_dict` roundtrip | Use optional fields with defaults, maintain backward compatibility |
| State machine changes | New states (OPERATIONAL vs SECURITY) require transition table update | Keep existing security states, add operational status as separate field |
| Topology expansion | 26→100 devices changes `FIXED_POSITIONS`, `DEFAULT_DEVICES` | Generate positions algorithmically or extend static dict |
| API layer | New FastAPI service may conflict with Streamlit imports | Separate `backend/` directory, shared Python modules |
| Shared state | Multiple API requests need consistent twin state | Singleton pattern or app.state for topology/state_manager |
| WebSocket | Real-time events need event broadcasting from state manager | Add callback/observer pattern to `DigitalTwinStateManager` |

---

## 7. MIGRATION STRATEGY

**Phase 0: Audit** ✅ (This document)
**Phase 1: Expand Digital Twin to 100 Devices**
- Extend `Device` dataclass with new fields (operational_status, category, etc.)
- Create deterministic topology generator for 100 devices
- Preserve existing 26 devices and their identities
- Add tests for 100 devices, unique IPs/MACs, valid graph

**Phase 2: FastAPI Backend**
- Create `backend/` with `api/routes/`, `api/schemas/`, `services/`
- Implement all required endpoints calling existing Python modules
- Add shared state management (singleton topology + state manager)
- Add CORS, input validation, error handling
- Keep Streamlit working as fallback

**Phase 3: React Frontend**
- Create `frontend/` with Vite + React + TypeScript + Tailwind + shadcn/ui
- Implement 7 pages with React Flow for topology
- Connect to FastAPI backend
- Professional SOC dark theme

**Phase 4: Integration & Polish**
- End-to-end workflow verification
- Update documentation
- Run all tests (existing + new)

---

## 8. TEST BASELINE (VERIFIED)

```
Core Tests (74 passing):
├── test_devices.py          14 tests
├── test_topology.py         16 tests
├── test_state.py            11 tests
├── test_preprocessing.py    13 tests
├── test_ml.py               7 tests
└── test_network.py          10 tests
    └── Total: 74 passed in ~12s

Validation Tests (additional):
├── test_cross_day_validation.py   14 tests (slow - processes CSVs)
└── test_multi_day_validation.py   14 tests (slow - processes CSVs)
```
| Hostel Block | 6 | Switch, Student devices, AP, IoT, CCTV |

---

## 4. STATE MANAGEMENT APPROACH

**Current Pattern:**
- `CampusTopology` holds `NetworkX.DiGraph` + `dict[device_id -> Device]`
- `DigitalTwinStateManager` wraps topology, manages `_event_history: list[dict]`
- State mutations go through `DigitalTwinStateManager` methods
- ML predictions via `FlowPredictor.predict_batch()` call `state_mgr.record_anomaly()`
- Simulations via `demo.py` create synthetic flows → `FlowPredictor` → `state_mgr`

**Global Mutable State Risks:**
- `create_campus_topology()` creates new topology each call
- `DigitalTwinStateManager` instantiated per demo/session
- No singleton or shared state across processes
- Streamlit re-runs create fresh instances
- API layer would need consistent shared state

---

## 5. API INTEGRATION REQUIREMENTS

**Endpoints Needed (from master prompt):**
```
GET  /api/v1/health
GET  /api/v1/overview
GET  /api/v1/devices
GET  /api/v1/devices/{device_id}
GET  /api/v1/topology
GET  /api/v1/zones
GET  /api/v1/device-types
GET  /api/v1/events
GET  /api/v1/alerts
GET  /api/v1/models/metrics
POST /api/v1/predictions
POST /api/v1/simulations
GET  /api/v1/simulations/scenarios
POST /api/v1/twin/reset
```

**Integration Points:**
1. **Topology API** → `CampusTopology.graph` + `Device.to_dict()`
2. **Device State API** → `DigitalTwinStateManager.get_device_state()`, `get_compromised_devices()`
3. **Events API** → `DigitalTwinStateManager.get_event_history()`
4. **Simulation API** → `demo.py` functions (`run_attack_demo`, `reset_demo_state`)
5. **ML Metrics API** → Load `results/evaluation_results.json`, `results/multi_day_validation.json`
6. **Prediction API** → `FlowPredictor.predict_batch()` with `state_manager`
7. **Reset API** → Recreate topology + state manager
5. **Demo Controls** - Run sample traffic, simulate attacks, reset twin
6. **System Overview** - Status metrics and compromised device summary
│   └── multi_day_validation.py   # Multi-day training tests
├── dashboard/             # Streamlit UI (6 pages)
│   └── app.py
├── tests/                 # 74 core tests passing
├── data/
│   ├── raw/               # 8 CICIDS2017 CSVs (~864 MB)
│   └── processed/         # Train/test splits
├── models/                # .joblib artifacts (RF, ISO, scaler, features)
├── results/               # Evaluation outputs, plots
└── docs/                  # Architecture diagrams, experiments.md
```