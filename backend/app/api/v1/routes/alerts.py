"""Security alerts endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from backend.app.services.event_service import EventService
from backend.app.dependencies.twin import get_twin_state


router = APIRouter(prefix="/alerts", tags=["alerts"])


def get_event_service(twin_state=Depends(get_twin_state)) -> EventService:
    return EventService(twin_state.state_manager)


@router.get("")
async def list_alerts(
    severity: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    service: EventService = Depends(get_event_service),
) -> dict:
    """List security alerts with pagination and filtering."""
    result = service.get_alerts(
        page=page,
        page_size=page_size,
        severity=severity,
        status=status,
    )
    return result