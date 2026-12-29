# UI TEST REPORT — CAMPUS SENTINEL

## 1. Static Checks & Build

| Check | Command | Before | After |
|-------|---------|--------|-------|
| TypeScript check | `cd frontend && npx tsc -b --noEmit` | 60 errors across 9 files | **0 errors** |
| Linter (`oxlint`) | `cd frontend && npm run lint` | 0 errors, 66 warnings | **0 errors, 4 warnings** |
| Production build | `cd frontend && npm run build` | Failed (`tsc -b` exit 1) | **Succeeded (`577ms`)** |

## 2. Core Python Test Suite

- Command: `./denv/bin/pytest --ignore=tests/test_cross_day_validation.py --ignore=tests/test_multi_day_validation.py -q`
- Result: **74 passed in 1.96s** (slow CSV cross-day/multi-day validation tests excluded).
- Note: `backend/tests/` currently contains 0 test files.

## 3. Live Server & API Verification

Both servers were started locally (`uvicorn backend.app.main:app --port 8000` and `vite --port 5173`) and verified via HTTP requests:

| Endpoint / URL | Method | Observed Status | Notes |
|----------------|--------|-----------------|-------|
| `http://127.0.0.1:5173/` | `GET` | `200 OK` | Serves `Campus Sentinel — Digital Twin Security Platform` |
| `/api/v1/health` | `GET` | `200 OK` | `status: healthy` |
| `/api/v1/overview` | `GET` | `200 OK` | 101 devices, 91 connections |
| `/api/v1/devices?page=1&page_size=5` | `GET` | `200 OK` | Paginated device list |
| `/api/v1/topology` | `GET` | `200 OK` | Nodes, edges, metadata |
| `/api/v1/zones` | `GET` | `200 OK` | 7 zones |
| `/api/v1/events` | `GET` | `200 OK` | Paginated events |
| `/api/v1/alerts` | `GET` | `200 OK` | Paginated alerts |
| `/api/v1/simulations/scenarios` | `GET` | `200 OK` | 4 attack scenarios |
| `/api/v1/models/metrics` | `GET` | `200 OK` | Evaluation metrics & confusion matrix |
| `/api/v1/twin/reset` | `POST` | `200 OK` | `success: True, devices: 101` |
| `/api/v1/simulations` | `POST` | `400 Bad Request` | Pre-existing ML artifact mismatch (`X has 77 features, but RandomForestClassifier is expecting 5 features as input.`) |
| `/api/v1/models/predict` | `POST` | `500 Internal Server Error` | Same pre-existing ML artifact mismatch (`77` vs `5` features) |

## 4. Browser Verification & Remaining Limitations

- **Browser UI Verification:** Automated Chrome verification could not run because Chrome remote debugging (`DevToolsActivePort` at `/home/abhishek/.config/google-chrome/DevToolsActivePort`) is not enabled on this host. Live visual rendering, console error inspection, and interactive mobile/desktop DOM checks should be run in a browser with DevTools enabled.
- **Pre-existing Backend ML Artifact Issue:** The saved `models/random_forest.joblib` expects 5 features whereas `FlowPredictor` / `SimulationService` passes 77 features, causing `POST /api/v1/simulations` and `POST /api/v1/models/predict` to return errors (which the redesigned UI catches and displays cleanly).

