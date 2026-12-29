"""Device management endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query, HTTPException, Path

from backend.app.services.twin_service import TwinService
from backend.app.dependencies.twin import get_twin_state
from backend.app.schemas.device import DeviceListResponse, DeviceDetail, DeviceFilterParams


router = APIRouter(prefix="/devices", tags=["devices"])


def get_twin_service(twin_state=Depends(get_twin_state)) -> "TwinService":
    from backend.app.services.twin_service import TwinService
    return TwinService(twin_state.topology, twin_state.state_manager)


@router.get("", response_model=DeviceListResponse)
async def list_devices(
    service: "TwinService" = Depends(get_twin_service),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=500),
    search: Optional[str] = None,
    category: Optional[str] = None,
    device_type: Optional[str] = None,
    zone: Optional[str] = None,
    operational_status: Optional[str] = None,
    security_state: Optional[str] = None,
    vlan: Optional[str] = None,
    sort_by: str = "device_id",
    sort_order: str = "asc",
) -> DeviceListResponse:
    """List devices with pagination and filtering."""
    result = service.get_devices_paginated(
        page=page,
        page_size=page_size,
        search=search,
        category=category,
        device_type=device_type,
        zone=zone,
        operational_status=operational_status,
        security_state=security_state,
        vlan=vlan,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return DeviceListResponse(**result)


@router.get("/{device_id}", response_model=dict)
async def get_device(
    device_id: str = Path(..., description="Device ID"),
    service: "TwinService" = Depends(get_twin_service),
) -> dict:
    """Get detailed device information."""
    try:
        return service.get_device_detail(device_id)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Device '{device_id}' not found")