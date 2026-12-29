"""Attack simulation endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Body

from backend.app.services.simulation_service import SimulationService
from backend.app.dependencies.twin import get_twin_state
from backend.app.schemas.simulation import (
    ScenariosResponse,
    ScenarioInfo,
    SimulationRequest,
    SimulationResult,
)


router = APIRouter(prefix="/simulations", tags=["simulations"])


def get_simulation_service(twin_state=Depends(get_twin_state)) -> SimulationService:
    return SimulationService(twin_state.topology, twin_state.state_manager)


@router.get("/scenarios", response_model=ScenariosResponse)
async def get_scenarios(
    service: SimulationService = Depends(get_simulation_service),
) -> ScenariosResponse:
    """Get available attack simulation scenarios."""
    scenarios = service.get_scenarios()
    return ScenariosResponse(scenarios=[ScenarioInfo(**s) for s in scenarios])


@router.post("", response_model=SimulationResult)
async def run_simulation(
    request: SimulationRequest = Body(...),
    service: SimulationService = Depends(get_simulation_service),
) -> SimulationResult:
    """Run an attack simulation against a target device."""
    try:
        result = service.run_simulation(
            scenario=request.scenario,
            target_device_id=request.target_device_id,
            num_flows=request.num_flows,
        )
        return SimulationResult(**result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))