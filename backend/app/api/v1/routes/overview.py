"""System overview endpoint."""

from fastapi import APIRouter, Depends

from backend.app.services.twin_service import TwinService
from backend.app.dependencies.twin import get_twin_state
from backend.app.schemas.overview import OverviewResponse


router = APIRouter(prefix="/overview", tags=["overview"])


def get_twin_service(twin_state=Depends(get_twin_state)) -> TwinService:
    return TwinService(twin_state.topology, twin_state.state_manager)


@router.get("", response_model=OverviewResponse)
async def get_overview(service: TwinService = Depends(get_twin_service)) -> OverviewResponse:
    """Get system overview statistics."""
    data = service.get_overview()
    return OverviewResponse(stats=data)