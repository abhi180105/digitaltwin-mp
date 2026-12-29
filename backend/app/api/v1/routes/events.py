"""Event history endpoints."""

from typing import Optional
from datetime import datetime

from fastapi import APIRouter, Depends, Query, HTTPException

from backend.app.services.event_service import EventService
from backend.app.dependencies.twin import get_twin_state
from backend.app.schemas.event import EventListResponse, EventFilterParams, EventDetail


router = APIRouter(prefix="/events", tags=["events"])


def get_event_service(twin_state=Depends(get_twin_state)) -> EventService:
    return EventService(twin_state.state_manager)


@router.get("", response_model=EventListResponse)
async def list_events(
    event_type: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    device_id: Optional[str] = Query(None),
    start_time: Optional[str] = Query(None),
    end_time: Optional[str] = Query(None),
    sort_by: str = "timestamp",
    sort_order: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    service: EventService = Depends(get_event_service),
) -> EventListResponse:
    """List events with pagination and filtering."""
    from datetime import datetime

    start_dt = datetime.fromisoformat(start_time) if start_time else None
    end_dt = datetime.fromisoformat(end_time) if end_time else None

    result = service.get_events(
        page=page,
        page_size=page_size,
        event_type=event_type,
        severity=severity,
        device_id=device_id,
        start_time=start_dt,
        end_time=end_dt,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return EventListResponse(**result)


@router.get("/{event_id}", response_model=EventDetail)
async def get_event(
    event_id: int,
    service: EventService = Depends(get_event_service),
) -> EventDetail:
    """Get a single event by ID."""
    event = service.get_event(event_id)
    if not event:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    return EventDetail(**event)