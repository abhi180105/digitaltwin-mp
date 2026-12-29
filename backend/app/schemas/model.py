"""Pydantic schemas for ML model API responses."""

from typing import Dict, List, Any, Optional
from pydantic import BaseModel, Field


class ConfusionMatrix(BaseModel):
    """Confusion matrix values."""
    tn: int
    fp: int
    fn: int
    tp: int


class ModelMetrics(BaseModel):
    """ML model evaluation metrics."""
    model: str
    type: str  # "supervised" or "unsupervised"
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    false_positive_rate: float
    roc_auc: Optional[float] = None
    confusion_matrix: Optional[ConfusionMatrix] = None
    note: Optional[str] = None


class ModelMetricsResponse(BaseModel):
    """ML model metrics response."""
    models: List[ModelMetrics]
    dataset_info: Optional[Dict[str, Any]] = None
    validation_methodology: Optional[str] = None
    available: bool = True


class PredictionRequest(BaseModel):
    """Request for ML prediction on custom flow data."""
    flows: List[Dict[str, Any]]
    dst_ip_col: str = "destination_ip"
    pre_scaled: bool = False


class PredictionResult(BaseModel):
    """ML prediction result for a flow."""
    flow_index: int
    destination_ip: str
    prediction: str  # "NORMAL" or "ATTACK"
    risk_score: float
    confidence: float
    device_id: Optional[str] = None


class PredictionResponse(BaseModel):
    """Batch prediction response."""
    predictions: List[PredictionResult]
    total: int
    attack_count: int
    normal_count: int