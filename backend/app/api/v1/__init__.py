"""API v1 router aggregation."""

from fastapi import APIRouter

from backend.app.api.v1.routes import (
    health,
    overview,
    devices,
    topology,
    zones,
    events,
    alerts,
    simulations,
    models,
    twin,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(health.router)
api_router.include_router(overview.router)
api_router.include_router(devices.router)
api_router.include_router(topology.router)
api_router.include_router(zones.router)
api_router.include_router(events.router)
api_router.include_router(alerts.router)
api_router.include_router(simulations.router)
api_router.include_router(models.router)
api_router.include_router(twin.router)