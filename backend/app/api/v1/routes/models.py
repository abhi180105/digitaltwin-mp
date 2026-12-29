"""ML model metrics and prediction endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Body

from backend.app.services.ml_service import MLService
from backend.app.schemas.model import (
    ModelMetricsResponse,
    PredictionRequest,
    PredictionResponse,
)


router = APIRouter(prefix="/models", tags=["models"])


def get_ml_service() -> MLService:
    return MLService()


@router.get("/metrics", response_model=ModelMetricsResponse)
async def get_model_metrics(
    service: MLService = Depends(get_ml_service),
) -> ModelMetricsResponse:
    """Get ML model evaluation metrics."""
    data = service.get_metrics()
    return ModelMetricsResponse(**data)


@router.post("/predict", response_model=PredictionResponse)
async def predict(
    request: PredictionRequest = Body(...),
    service: MLService = Depends(get_ml_service),
) -> PredictionResponse:
    """Run ML predictions on custom flow data."""
    try:
        result = service.predict(
            flows=request.flows,
            dst_ip_col=request.dst_ip_col,
            pre_scaled=request.pre_scaled,
        )
        return PredictionResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@router.post("/evaluate", response_model=ModelMetricsResponse)
async def evaluate_models(
    service: MLService = Depends(get_ml_service),
) -> ModelMetricsResponse:
    """Re-evaluate models on test data."""
    data = service.evaluate()
    return ModelMetricsResponse(**data)