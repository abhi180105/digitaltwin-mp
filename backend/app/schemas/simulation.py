"""Pydantic schemas for simulation API requests and responses."""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class AttackScenario(str, Enum):
    PORT_SCAN = "port_scan"
    DDOS = "ddos"
    BRUTE_FORCE = "brute_force"
    UNAUTHORIZED_ACCESS = "unauthorized_access"


class ScenarioInfo(BaseModel):
    """Attack scenario information."""
    id: str
    name: str
    description: str
    risk_base: float
    confidence_base: float
    traffic_pattern: str


class ScenariosResponse(BaseModel):
    """Available attack scenarios."""
    scenarios: List[ScenarioInfo]


class SimulationRequest(BaseModel):
    """Request to run an attack simulation."""
    scenario: AttackScenario
    target_device_id: str
    num_flows: int = Field(default=10, ge=1, le=1000)


class SimulationResult(BaseModel):
    """Result of an attack simulation."""
    scenario: str
    scenario_name: str
    target_device: str
    target_ip: str
    flows_generated: int
    attack_predictions: int
    normal_predictions: int
    avg_risk_score: float
    max_risk_score: float
    final_device_status: str
    final_risk_score: float
    timestamp: str
    events: List[Dict[str, Any]] = []


class ResetResponse(BaseModel):
    """Response for twin reset operation."""
    success: bool
    message: str
    device_count: int
    connection_count: int