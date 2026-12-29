"""Health check endpoint."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from backend.app.core.config import get_settings


class HealthResponse(BaseModel):
    status: str = "healthy"
    service: str = "digital-twin-api"
    version: str = "1.0.0"


router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=HealthResponse)
async def health_check(settings=Depends(get_settings)) -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(
        status="healthy",
        service="digital-twin-api",
        version="1.0.0"
    )