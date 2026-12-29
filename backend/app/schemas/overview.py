"""Pydantic schemas for overview API responses."""

from typing import Dict, List, Any, Optional
from pydantic import BaseModel, Field


class OverviewStats(BaseModel):
    """System overview statistics."""
    total_devices: int
    online_devices: int
    offline_devices: int
    maintenance_devices: int
    devices_by_category: Dict[str, int]
    devices_by_zone: Dict[str, int]
    security_distribution: Dict[str, int]
    total_connections: int
    total_events: int
    critical_alerts: int
    avg_risk_score: float
    high_risk_devices: int


class OverviewResponse(BaseModel):
    """System overview response."""
    stats: OverviewStats
    recent_events: List[Dict[str, Any]] = []
    recent_simulations: List[Dict[str, Any]] = []
    zone_risk_distribution: Dict[str, float] = {}