"""Pydantic schemas for device-related API responses."""

from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field, field_serializer
from enum import Enum


class SecurityState(str, Enum):
    NORMAL = "NORMAL"
    WARNING = "WARNING"
    SUSPICIOUS = "SUSPICIOUS"
    UNDER_ATTACK = "UNDER_ATTACK"
    COMPROMISED = "COMPROMISED"
    OFFLINE = "OFFLINE"


class OperationalStatus(str, Enum):
    ONLINE = "ONLINE"
    OFFLINE = "OFFLINE"
    MAINTENANCE = "MAINTENANCE"


class DeviceCategory(str, Enum):
    NETWORK = "Network"
    SERVER = "Server"
    ENDPOINT = "Endpoint"
    IOT = "IoT"
    SECURITY = "Security"
    BUILDING = "Building"
    BACKUP = "Backup"


class DeviceBase(BaseModel):
    """Base device fields shared across schemas."""
    device_id: str
    name: str
    device_type: str
    ip_address: str
    mac_address: str
    location: str
    department: str
    vlan: str
    subnet: str = ""
    category: str = ""
    zone: str = ""
    operating_system: str = ""
    firmware_version: str = ""
    operational_status: OperationalStatus = OperationalStatus.ONLINE
    security_state: SecurityState = SecurityState.NORMAL
    status: SecurityState = SecurityState.NORMAL  # Legacy
    risk_score: float = 0.0
    last_seen: Optional[datetime] = None
    metadata: Dict[str, Any] = {}

    @field_serializer("operational_status", "security_state", "status")
    def serialize_enum(self, value: Enum) -> str:
        return value.value if isinstance(value, Enum) else value


class DeviceListItem(DeviceBase):
    """Device item for list responses."""
    pass


class DeviceDetail(DeviceBase):
    """Detailed device response with connected devices and recent events."""
    connected_devices: List[str] = []
    recent_events: List[Dict[str, Any]] = []


class DeviceListResponse(BaseModel):
    """Paginated device list response."""
    items: List[DeviceListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class DeviceFilterParams(BaseModel):
    """Query parameters for filtering devices."""
    search: Optional[str] = None
    category: Optional[str] = None
    device_type: Optional[str] = None
    zone: Optional[str] = None
    operational_status: Optional[OperationalStatus] = None
    security_state: Optional[SecurityState] = None
    vlan: Optional[str] = None
    sort_by: Optional[str] = "device_id"
    sort_order: Optional[str] = "asc"
    page: int = 1
    page_size: int = 20

    class Config:
        use_enum_values = True