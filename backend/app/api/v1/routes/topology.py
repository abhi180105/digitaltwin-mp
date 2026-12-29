"""Network topology endpoint."""

from fastapi import APIRouter, Depends

from backend.app.services.twin_service import TwinService
from backend.app.dependencies.twin import get_twin_state


router = APIRouter(prefix="/topology", tags=["topology"])


def get_twin_service(twin_state=Depends(get_twin_state)) -> "TwinService":
    from backend.app.services.twin_service import TwinService
    return TwinService(twin_state.topology, twin_state.state_manager)


@router.get("")
async def get_topology(
    service: "TwinService" = Depends(get_twin_service),
) -> dict:
    """Get network topology for React Flow visualization."""
    return service.get_topology_data()