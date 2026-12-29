"""Digital Twin management endpoints."""

from fastapi import APIRouter, Depends

from backend.app.services.twin_service import TwinService
from backend.app.dependencies.twin import get_twin_state
from backend.app.schemas.simulation import ResetResponse


router = APIRouter(prefix="/twin", tags=["twin"])


def get_twin_service(twin_state=Depends(get_twin_state)) -> "TwinService":
    from backend.app.services.twin_service import TwinService
    return TwinService(twin_state.topology, twin_state.state_manager)


@router.post("/reset", response_model=ResetResponse)
async def reset_twin(
    service: "TwinService" = Depends(get_twin_service),
) -> ResetResponse:
    """Reset the Digital Twin to initial state."""
    result = service.reset_all()
    return ResetResponse(**result)