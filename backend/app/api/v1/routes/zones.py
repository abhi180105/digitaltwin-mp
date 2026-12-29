"""Zone and device type endpoints."""

from fastapi import APIRouter, Depends

from backend.app.services.twin_service import TwinService
from backend.app.dependencies.twin import get_twin_state


router = APIRouter(prefix="/zones", tags=["zones"])


def get_twin_service(twin_state=Depends(get_twin_state)) -> "TwinService":
    from backend.app.services.twin_service import TwinService
    return TwinService(twin_state.topology, twin_state.state_manager)


@router.get("")
async def get_zones(
    service: "TwinService" = Depends(get_twin_service),
) -> list:
    """Get all zones with device counts and distributions."""
    return service.get_zones()


@router.get("/device-types")
async def get_device_types(
    service: "TwinService" = Depends(get_twin_service),
) -> list:
    """Get device type summaries."""
    return service.get_device_types()