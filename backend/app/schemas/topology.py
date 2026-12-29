"""Pydantic schemas for topology-related API responses."""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from enum import Enum


class TopologyNodeData(BaseModel):
    """Data payload for a topology node (device)."""
    name: str
    device_type: str
    category: str
    zone: str
    ip_address: str
    operational_status: str
    security_state: str
    risk_score: float


class TopologyNode(BaseModel):
    """Topology node compatible with React Flow."""
    id: str
    type: str = "network_device"
    position: Dict[str, float]
    data: TopologyNodeData


class TopologyEdge(BaseModel):
    """Topology edge compatible with React Flow."""
    id: str
    source: str
    target: str


class TopologyResponse(BaseModel):
    """Topology response for React Flow visualization."""
    nodes: List[TopologyNode]
    edges: List[TopologyEdge]
    metadata: Dict[str, Any]


class ZoneSummary(BaseModel):
    """Summary information for a zone."""
    zone: str
    device_count: int
    categories: Dict[str, int]
    operational_distribution: Dict[str, int]
    security_distribution: Dict[str, int]
    avg_risk_score: float


class DeviceTypeSummary(BaseModel):
    """Summary information for a device type."""
    device_type: str
    count: int
    zones: Dict[str, int]