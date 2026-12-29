"""Pydantic schemas for event and alert API responses."""

from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field
from enum import Enum


class EventSeverity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class EventType(str, Enum):
    STATE_CHANGE = "state_change"
    ANOMALY = "anomaly"
    SIMULATION = "simulation"
    RESET = "reset"
    RISK_UPDATE = "risk_update"


class EventBase(BaseModel):
    """Base event fields."""
    timestamp: datetime
    device_id: str
    device_name: str
    location: str
    event_type: EventType
    severity: EventSeverity
    message: str


class EventDetail(EventBase):
    """Detailed event with all fields."""
    previous_status: Optional[str] = None
    new_status: Optional[str] = None
    risk_score: Optional[float] = None
    prediction: Optional[str] = None
    confidence: Optional[float] = None
    source_ip: Optional[str] = None
    reason: Optional[str] = None


class EventListResponse(BaseModel):
    """Paginated event list response."""
    items: List[EventDetail]
    total: int
    page: int
    page_size: int
    total_pages: int


class EventFilterParams(BaseModel):
    """Query parameters for filtering events."""
    event_type: Optional[str] = None
    severity: Optional[str] = None
    device_id: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    sort_by: str = "timestamp"
    sort_order: str = "desc"
    page: int = 1
    page_size: int = 50


class AlertFilterParams(BaseModel):
    """Query parameters for filtering alerts."""
    severity: Optional[str] = None
    status: Optional[str] = None
    page: int = 1
    page_size: int = 50