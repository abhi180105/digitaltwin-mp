"""
digital_twin/devices.py
=======================
Device data model for the AI-Driven Digital Twin Framework.

Each campus device is represented as a Python dataclass with
structured attributes, explicit status states, and validation helpers.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

# Security states (for threat detection)
VALID_SECURITY_STATES = frozenset({"NORMAL", "WARNING", "SUSPICIOUS", "UNDER_ATTACK", "COMPROMISED", "OFFLINE"})

# Operational states (for device availability)
VALID_OPERATIONAL_STATUSES = frozenset({"ONLINE", "OFFLINE", "MAINTENANCE"})

# Device categories (high-level grouping)
VALID_CATEGORIES = frozenset({
    "Network",
    "Server",
    "Endpoint",
    "IoT",
    "Security",
    "Building",
    "Backup",
})

# Device types (specific device roles)
VALID_TYPES = frozenset({
    "External",
    "Security",
    "Router",
    "Switch",
    "Server",
    "IoT",
    "Endpoint",
    "AccessPoint",
    "Monitoring",
    "Firewall",
    "IDS",
    "VPN",
    "NAC",
    "SIEM",
    "WebServer",
    "DatabaseServer",
    "AuthServer",
    "DNSServer",
    "DHCPServer",
    "LMSServer",
    "FileServer",
    "AppServer",
    "BackupServer",
    "VirtualizationHost",
    "StudentDesktop",
    "FacultyWorkstation",
    "LabComputer",
    "Laptop",
    "Printer",
    "CCTV",
    "RFIDReader",
    "SmartLock",
    "EnvironmentalSensor",
    "SmartLighting",
    "AttendanceTerminal",
    "SmartDisplay",
    "BiometricTerminal",
    "AccessController",
    "BMSController",
    "DigitalSignage",
    "WirelessController",
    "WirelessAP",
    "CoreRouter",
    "DistributionSwitch",
    "AccessSwitch",
    "NetworkGateway",
})

# Campus zones
VALID_ZONES = frozenset({
    "External",
    "Server Room",
    "Academic Block",
    "Admin Block",
    "Administration Block",
    "Hostel Block",
    "Campus Perimeter",
    "Data Center",
    "Operations Center",
})

# Security state transitions (source → set of reachable states)
SECURITY_STATE_TRANSITIONS: dict[str, frozenset[str]] = {
    "NORMAL":       frozenset({"WARNING", "SUSPICIOUS", "OFFLINE"}),
    "WARNING":      frozenset({"NORMAL", "SUSPICIOUS", "UNDER_ATTACK", "OFFLINE"}),
    "SUSPICIOUS":   frozenset({"NORMAL", "WARNING", "UNDER_ATTACK", "OFFLINE"}),
    "UNDER_ATTACK": frozenset({"SUSPICIOUS", "WARNING", "NORMAL", "COMPROMISED", "OFFLINE"}),
    "COMPROMISED":  frozenset({"SUSPICIOUS", "WARNING", "NORMAL", "OFFLINE"}),
    "OFFLINE":      frozenset({"NORMAL"}),
}

# Operational status transitions
OPERATIONAL_STATUS_TRANSITIONS: dict[str, frozenset[str]] = {
    "ONLINE":      frozenset({"OFFLINE", "MAINTENANCE"}),
    "OFFLINE":     frozenset({"ONLINE"}),
    "MAINTENANCE": frozenset({"ONLINE", "OFFLINE"}),
}

# Legacy alias for backward compatibility
VALID_STATUSES = VALID_SECURITY_STATES
STATE_TRANSITIONS = SECURITY_STATE_TRANSITIONS


# ---------------------------------------------------------------------------
# Device dataclass
# ---------------------------------------------------------------------------

@dataclass
class Device:
    """Represents a single network device in the campus Digital Twin."""

    # Required identifiers
    device_id: str
    name: str
    device_type: str
    ip_address: str
    mac_address: str
    location: str
    department: str
    vlan: str

    # Network identity
    subnet: str = ""
    category: str = ""           # Network, Server, Endpoint, IoT, Security, Building, Backup
    zone: str = ""               # Campus zone (External, Server Room, Academic Block, etc.)

    # Device info
    operating_system: str = ""
    firmware_version: str = ""

    # State separation: operational vs security
    operational_status: str = "ONLINE"   # ONLINE, OFFLINE, MAINTENANCE
    security_state: str = "NORMAL"       # NORMAL, WARNING, SUSPICIOUS, UNDER_ATTACK, COMPROMISED, OFFLINE

    # Legacy field (maps to security_state for backward compatibility)
    status: str = "NORMAL"

    # Risk and monitoring
    risk_score: float = 0.0
    last_seen: Optional[datetime] = None

    # Internal — not passed by callers
    _event_log: list[dict] = field(default_factory=list, repr=False)
    metadata: dict = field(default_factory=dict, repr=False)

    # ------------------------------------------------------------------
    # Post-init validation
    # ------------------------------------------------------------------

    def __post_init__(self) -> None:
        # Backward compatibility: sync status and security_state
        if self.status != "NORMAL" and self.security_state == "NORMAL":
            self.security_state = self.status
        elif self.security_state != "NORMAL" and self.status == "NORMAL":
            self.status = self.security_state

        self._validate()

    def _validate(self) -> None:
        if not self.device_id:
            raise ValueError("device_id must not be empty.")
        if self.device_type not in VALID_TYPES:
            raise ValueError(
                f"Invalid device_type '{self.device_type}'. "
                f"Must be one of: {sorted(VALID_TYPES)}"
            )
        if self.category and self.category not in VALID_CATEGORIES:
            raise ValueError(
                f"Invalid category '{self.category}'. "
                f"Must be one of: {sorted(VALID_CATEGORIES)}"
            )
        if self.zone and self.zone not in VALID_ZONES:
            raise ValueError(
                f"Invalid zone '{self.zone}'. "
                f"Must be one of: {sorted(VALID_ZONES)}"
            )
        # Validate security state
        if self.security_state not in VALID_SECURITY_STATES:
            raise ValueError(
                f"Invalid security_state '{self.security_state}'. "
                f"Must be one of: {sorted(VALID_SECURITY_STATES)}"
            )
        # Validate operational status
        if self.operational_status not in VALID_OPERATIONAL_STATUSES:
            raise ValueError(
                f"Invalid operational_status '{self.operational_status}'. "
                f"Must be one of: {sorted(VALID_OPERATIONAL_STATUSES)}"
            )
        # Legacy status field (alias for security_state)
        if self.status not in VALID_STATUSES:
            raise ValueError(
                f"Invalid status '{self.status}'. "
                f"Must be one of: {sorted(VALID_STATUSES)}"
            )
        if not (0.0 <= self.risk_score <= 1.0):
            raise ValueError(
                f"risk_score must be in [0.0, 1.0], got {self.risk_score}"
            )

    # ------------------------------------------------------------------
    # State management
    # ------------------------------------------------------------------

    def transition_security_state(self, new_state: str, reason: str = "") -> None:
        """
        Transition the device to a new security state.

        Parameters
        ----------
        new_state:
            Target security state string.
        reason:
            Human-readable reason for the transition.

        Raises
        ------
        ValueError:
            If the transition is not permitted.
        """
        if new_state not in VALID_SECURITY_STATES:
            raise ValueError(f"Unknown security state: '{new_state}'")

        allowed = SECURITY_STATE_TRANSITIONS.get(self.security_state, frozenset())
        if new_state not in allowed:
            raise ValueError(
                f"Transition '{self.security_state}' → '{new_state}' is not allowed "
                f"for device '{self.device_id}'."
            )

        old_state = self.security_state
        self.security_state = new_state
        self.status = new_state  # Keep legacy field in sync
        self.last_seen = datetime.now()

        event = {
            "timestamp": self.last_seen.isoformat(),
            "device_id": self.device_id,
            "previous_status": old_state,
            "new_status": new_state,
            "risk_score": self.risk_score,
            "reason": reason,
        }
        self._event_log.append(event)

        logger.info(
            "Device %s: %s → %s | risk=%.2f | reason=%s",
            self.device_id, old_state, new_state, self.risk_score, reason
        )

    def transition_operational_status(self, new_status: str, reason: str = "") -> None:
        """
        Transition the device to a new operational status.

        Parameters
        ----------
        new_status:
            Target operational status string.
        reason:
            Human-readable reason for the transition.

        Raises
        ------
        ValueError:
            If the transition is not permitted.
        """
        if new_status not in VALID_OPERATIONAL_STATUSES:
            raise ValueError(f"Unknown operational status: '{new_status}'")

        allowed = OPERATIONAL_STATUS_TRANSITIONS.get(self.operational_status, frozenset())
        if new_status not in allowed:
            raise ValueError(
                f"Transition '{self.operational_status}' → '{new_status}' is not allowed "
                f"for device '{self.device_id}'."
            )

        old_status = self.operational_status
        self.operational_status = new_status
        self.last_seen = datetime.now()

        event = {
            "timestamp": self.last_seen.isoformat(),
            "device_id": self.device_id,
            "previous_operational_status": old_status,
            "new_operational_status": new_status,
            "reason": reason,
        }
        self._event_log.append(event)

        logger.info(
            "Device %s: operational %s → %s | reason=%s",
            self.device_id, old_status, new_status, reason
        )

    # Legacy alias for backward compatibility
    def transition_to(self, new_status: str, reason: str = "") -> None:
        """Legacy method - transitions security state."""
        self.transition_security_state(new_status, reason)

    def update_risk_score(self, score: float) -> None:
        """Update risk score clamped to [0.0, 1.0]."""
        if not isinstance(score, (int, float)):
            raise TypeError(f"risk_score must be numeric, got {type(score)}")
        self.risk_score = float(max(0.0, min(1.0, score)))
        self.last_seen = datetime.now()

    def reset(self) -> None:
        """Reset device to NORMAL with zero risk."""
        self.security_state = "NORMAL"
        self.status = "NORMAL"
        self.risk_score = 0.0
        self.last_seen = datetime.now()

    # ------------------------------------------------------------------
    # Queries
    # ------------------------------------------------------------------

    @property
    def is_compromised(self) -> bool:
        return self.security_state in {"SUSPICIOUS", "UNDER_ATTACK", "COMPROMISED"}

    @property
    def is_online(self) -> bool:
        return self.operational_status == "ONLINE"

    @property
    def event_history(self) -> list[dict]:
        return list(self._event_log)

    def to_dict(self) -> dict:
        """Return a serialisable representation of the device."""
        return {
            "device_id": self.device_id,
            "name": self.name,
            "device_type": self.device_type,
            "ip_address": self.ip_address,
            "mac_address": self.mac_address,
            "location": self.location,
            "department": self.department,
            "vlan": self.vlan,
            "subnet": self.subnet,
            "category": self.category,
            "zone": self.zone,
            "operating_system": self.operating_system,
            "firmware_version": self.firmware_version,
            "operational_status": self.operational_status,
            "security_state": self.security_state,
            "status": self.status,  # Legacy
            "risk_score": round(self.risk_score, 4),
            "last_seen": self.last_seen.isoformat() if self.last_seen else None,
            "metadata": self.metadata,
        }

    # ------------------------------------------------------------------
    # Factory helpers
    # ------------------------------------------------------------------

    @classmethod
    def from_dict(cls, data: dict) -> "Device":
        """Create a Device from a dictionary (e.g. loaded from JSON)."""
        last_seen = data.get("last_seen")
        if isinstance(last_seen, str):
            last_seen = datetime.fromisoformat(last_seen)
        return cls(
            device_id=data["device_id"],
            name=data["name"],
            device_type=data["device_type"],
            ip_address=data["ip_address"],
            mac_address=data["mac_address"],
            location=data["location"],
            department=data["department"],
            vlan=data["vlan"],
            subnet=data.get("subnet", ""),
            category=data.get("category", ""),
            zone=data.get("zone", ""),
            operating_system=data.get("operating_system", ""),
            firmware_version=data.get("firmware_version", ""),
            operational_status=data.get("operational_status", "ONLINE"),
            security_state=data.get("security_state", data.get("status", "NORMAL")),
            status=data.get("status", "NORMAL"),
            risk_score=data.get("risk_score", 0.0),
            last_seen=last_seen,
            metadata=data.get("metadata", {}),
        )
