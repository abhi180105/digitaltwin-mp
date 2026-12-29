# PHASE 2 BACKEND AUDIT DOCUMENT

## 1. EXISTING ARCHITECTURE OVERVIEW

```
digitaltwin-mp/
├── digital_twin/          # Core Digital Twin Engine
│   ├── devices.py         # Device dataclass + state machine (5 states)
│   ├── topology.py        # NetworkX DiGraph (26/100 devices, 9 zones)
│   ├── state.py           # DigitalTwinStateManager + risk scoring
│   ├── network.py         # Matplotlib visualization + CLI
│   ├── demo.py            # 4 attack simulations
│   ├── gen_100.py         # 100-device topology generator
│   ├── topology_100_data.py  # Generated 100-device data
│   └── interactive_topology.py  # Plotly interactive viz
├── ml/                    # Machine Learning Pipeline
│   ├── preprocess.py      # CICIDS2017 preprocessing (no leakage)
│   ├── train.py           # RF (99.91% acc) + Isolation Forest
│   ├── predict.py         # FlowPredictor → Digital Twin integration
│   ├── evaluate.py        # Metrics + confusion matrices + ROC
│   ├── cross_day_validation.py   # Day-to-day generalization
│   └── multi_day_validation.py   # Multi-day training tests
├── dashboard/             # Streamlit UI (6 pages)
│   └── app.py
---

## 2. EXISTING KEY CLASSES AND FUNCTIONS

### digital_twin/devices.py

**Device Dataclass**
- Fields: device_id, name, device_type, ip_address, mac_address, location, department, vlan, subnet, category, zone, operating_system, firmware_version, operational_status, security_state, status (legacy), risk_score, last_seen, metadata
- Security States: NORMAL, WARNING, SUSPICIOUS, UNDER_ATTACK, COMPROMISED, OFFLINE
- Operational Statuses: ONLINE, OFFLINE, MAINTENANCE
- State Transitions: Validated via SECURITY_STATE_TRANSITIONS and OPERATIONAL_STATUS_TRANSITIONS
- Methods: transition_security_state(), transition_operational_status(), transition_to() (legacy), update_risk_score(), reset(), to_dict(), from_dict()

**Constants:**
- VALID_SECURITY_STATES (frozenset)
- VALID_OPERATIONAL_STATUSES (frozenset)
- VALID_CATEGORIES (frozenset)
- VALID_TYPES (frozenset)
- VALID_ZONES (frozenset)
- SECURITY_STATE_TRANSITIONS (dict)
- OPERATIONAL_STATUS_TRANSITIONS (dict)

### digital_twin/topology.py

**CampusTopology Class**
- _graph: nx.DiGraph
- _devices: dict[device_id -> Device]
- Methods: add_device(), connect_devices(), get_device(), get_device_by_ip(), get_neighbors(), all_devices(), device_count(), edge_count(), update_device_status(), update_risk_score(), graph (property), summary()

**Factory Functions:**
- create_campus_topology() - 26-device topology (DEFAULT_DEVICES)
- create_campus_topology_100() - 100-device topology (DEVICES_100, EDGES_100)

**Data:**
- DEFAULT_DEVICES: list[dict] - 26 devices
- DEFAULT_EDGES: list[tuple] - edges with bandwidth/latency
- DEVICES_100: list[dict] - 100 devices (from topology_100_data)
- EDGES_100: list[tuple] - 100-device edges (from topology_100_data)

### digital_twin/state.py

**DigitalTwinStateManager Class**
- Wraps CampusTopology
- _event_history: list[dict]
- Methods:
  - update_device_state(device_id, new_status, reason) -> dict
  - update_risk_score(device_id, score, reason, auto_transition) -> Optional[dict]
  - record_anomaly(device_id, risk_score, prediction, confidence, source_ip) -> dict
  - reset_device(device_id, reason) -> dict
  - get_device_state(device_id) -> dict
  - get_event_history(limit) -> list[dict]
  - get_topology_summary() -> dict
  - get_compromised_devices() -> list[dict]

**Helper:**
- risk_to_status(risk: float) -> str

### digital_twin/demo.py

**Attack Scenarios:**
- port_scan, ddos, brute_force, unauthorized_access
- Each with name, description, risk_base, confidence_base, traffic_pattern

**Key Functions:**
- run_attack_demo(attack_type, target_device_id, topo, mgr, num_flows) -> dict
---

## 3. STATE OWNERSHIP AND MUTABILITY

**Current Pattern:**
- `CampusTopology` holds NetworkX DiGraph + dict of Device objects
- `DigitalTwinStateManager` wraps topology, manages `_event_history`
- State mutations go through `DigitalTwinStateManager` methods
- ML predictions via `FlowPredictor.predict_batch()` call `state_mgr.record_anomaly()`
- Simulations via `demo.py` create synthetic flows → `FlowPredictor` → `state_mgr`

**Global Mutable State Risks:**
- `create_campus_topology()` creates new topology each call
- `DigitalTwinStateManager` instantiated per demo/session
- No singleton or shared state across processes
- Streamlit re-runs create fresh instances
- API layer needs consistent shared state

---

## 4. ML INTEGRATION POINTS

**Model Artifacts:**
- models/random_forest.joblib
- models/isolation_forest.joblib
- models/scaler.joblib
- models/feature_names.joblib

**Evaluation Artifacts:**
- results/evaluation_results.json
- results/multi_day_validation.json

**FlowPredictor:**
- Loads model artifacts on initialization
- predict_batch() accepts state_manager for Digital Twin integration
- Demo mode uses deterministic IP mapping (DEMO_DEVICE_IPS)

---

## 5. SIMULATION INTEGRATION

**Attack Scenarios (from demo.py):**
1. port_scan - risk_base=0.65, confidence_base=0.75
2. ddos - risk_base=0.85, confidence_base=0.90
3. brute_force - risk_base=0.75, confidence_base=0.80
4. unauthorized_access - risk_base=0.80, confidence_base=0.85

**run_attack_demo()** generates synthetic flows → FlowPredictor → state_mgr.record_anomaly()

---

## 6. EXISTING REUSABLE FUNCTIONALITY

| API Endpoint | Existing Function |
|---|---|
| GET /api/v1/health | N/A (simple) |
| GET /api/v1/overview | topology.summary(), mgr.get_topology_summary(), mgr.get_compromised_devices() |
| GET /api/v1/devices | topo.all_devices(), Device.to_dict() |
| GET /api/v1/devices/{id} | topo.get_device(), Device.to_dict() |
| GET /api/v1/topology | topo.graph, Device.to_dict() |
| GET /api/v1/zones | topo.all_devices() grouped by zone |
| GET /api/v1/device-types | topo.all_devices() grouped by device_type |
| GET /api/v1/events | mgr.get_event_history() |
| GET /api/v1/alerts | Filter mgr.get_event_history() for alerts |
| GET /api/v1/models/metrics | Load results/evaluation_results.json |
| POST /api/v1/predictions | FlowPredictor.predict_batch() |
| POST /api/v1/simulations | demo.run_attack_demo() |
| GET /api/v1/simulations/scenarios | demo.ATTACK_SCENARIOS |
| POST /api/v1/twin/reset | create_campus_topology_100() + new DigitalTwinStateManager |

---

## 7. INTEGRATION RISKS

1. **Shared State**: Need singleton pattern for topology + state manager to avoid recreating on every request
2. **Event History**: `_event_history` is in-memory list; reset clears it; need consistent behavior
3. **Topology Regeneration**: `create_campus_topology_100()` creates new instance; must use same instance across requests
4. **Thread Safety**: FastAPI handles concurrent requests; state mutations need synchronization
5. **Model Loading**: FlowPredictor loads model artifacts on init; should reuse instance
6. **Device References**: `CampusTopology._devices` dict holds Device objects; API must not expose internal objects directly

---

## 8. PROPOSED API ARCHITECTURE

```
backend/
├── app/
│   ├── main.py                    # FastAPI app, lifespan, CORS
│   ├── core/
│   │   ├── config.py              # Settings, env vars
│   │   ├── exceptions.py          # Custom exceptions, error handlers
│   │   └── dependencies.py        # Shared state dependency injection
│   ├── api/
│   │   └── v1/
│   │       ├── routes/
│   │       │   ├── health.py
│   │       │   ├── overview.py
│   │       │   ├── devices.py
│   │       │   ├── topology.py
│   │       │   ├── zones.py
│   │       │   ├── events.py
│   │       │   ├── alerts.py
│   │       │   ├── simulations.py
│   │       │   ├── models.py
│   │       │   └── twin.py
│   │       └── __init__.py
│   ├── schemas/
│   │   ├── device.py
│   │   ├── topology.py
│   │   ├── event.py
│   │   ├── simulation.py
│   │   ├── overview.py
│   │   └── model.py
│   └── services/
│       ├── twin_service.py        # Topology + state manager singleton
│       ├── device_service.py      # Device queries
│       ├── event_service.py       # Event history
│       ├── simulation_service.py  # Attack simulations
│       └── ml_service.py          # ML predictions + metrics
├── tests/
│   ├── test_health.py
│   ├── test_devices_api.py
│   ├── test_topology_api.py
│   ├── test_events_api.py
│   ├── test_simulations_api.py
│   └── test_integration.py
└── requirements.txt
```

---

## 9. DEPENDENCIES

**Existing:**
- pandas, numpy, scikit-learn, networkx, matplotlib, plotly, streamlit, joblib, pytest

**To Add:**
- fastapi>=0.109
- uvicorn>=0.27
- pydantic>=2.6
- python-multipart (for form data if needed)

---

## 10. TEST STRATEGY

- pytest with FastAPI TestClient
- Reuse existing test fixtures where possible
- Test all endpoints with valid/invalid inputs
- Integration test for full simulation workflow
- Ensure original 74 tests still pass

---

## 11. RUN INSTRUCTIONS

```bash
# Install dependencies
cd /home/abhishek/digitaltwin-mp
source denv/bin/activate
pip install fastapi uvicorn pydantic python-multipart

# Run backend
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000

# Access
# API: http://127.0.0.1:8000
# Swagger: http://127.0.0.1:8000/docs
# ReDoc: http://127.0.0.1:8000/redoc
```
- reset_demo_state(mgr, topo) -> None
- CLI with --attack, --device, --flows, --reset, --list-devices, --list-attacks

### ml/predict.py

**FlowPredictor Class**
- Loads Random Forest model, scaler, feature_names
- Methods:
  - predict_flow(flow: dict) -> dict
  - predict_batch(flows: pd.DataFrame, state_manager=None, dst_ip_col="destination_ip", pre_scaled=False) -> pd.DataFrame
  - demo_predict() - demo with CICIDS2017 test data

**Demo Mapping:**
- DEMO_DEVICE_IPS: list of 22 device IPs
- get_demo_device_ip(row_index) -> str
- add_demo_ips(flows) -> pd.DataFrame

### ml/evaluate.py

**evaluate_model(name, model, X_test, y_test, model_type) -> dict**
Returns metrics: accuracy, precision, recall, f1, fpr, auc, confusion_matrix
├── tests/                 # 74 core tests passing
├── data/
│   ├── raw/               # 8 CICIDS2017 CSVs (~864 MB)
│   └── processed/         # Train/test splits
├── models/                # .joblib artifacts (RF, ISO, scaler, features)
├── results/               # Evaluation outputs, plots
└── docs/                  # Architecture diagrams, experiments.md
```