"""Event service for event history and alerts."""

from typing import List, Dict, Any, Optional
from datetime import datetime

from digital_twin.state import DigitalTwinStateManager


class EventService:
    """Service for managing event history and alerts."""

    def __init__(self, state_manager: DigitalTwinStateManager):
        self._state_manager = state_manager

    def get_events(
        self,
        page: int = 1,
        page_size: int = 50,
        event_type: Optional[str] = None,
        severity: Optional[str] = None,
        device_id: Optional[str] = None,
        start_time: Optional[str] = None,
        end_time: Optional[str] = None,
        sort_by: str = "timestamp",
        sort_order: str = "desc",
    ) -> Dict[str, Any]:
        """Get paginated and filtered event history."""
        events = self._state_manager.get_event_history()

        # Apply filters
        if event_type:
            events = [e for e in events if e.get("event_type") == event_type]
        if severity:
            events = [e for e in events if e.get("severity") == severity]
        if device_id:
            events = [e for e in events if e.get("device_id") == device_id]
        if start_time:
            st = datetime.fromisoformat(start_time)
            events = [e for e in events if datetime.fromisoformat(e["timestamp"]) >= st]
        if end_time:
            et = datetime.fromisoformat(end_time)
            events = [e for e in events if datetime.fromisoformat(e["timestamp"]) <= et]

        # Sort
        reverse = sort_order.lower() == "desc"
        events.sort(key=lambda e: e.get(sort_by, ""), reverse=reverse)

        total = len(events)
        total_pages = (total + page_size - 1) // page_size
        start = (page - 1) * page_size
        end = start + page_size
        items = events[start:end]

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
        }

    def get_event(self, event_id: int) -> Optional[Dict[str, Any]]:
        """Get a single event by index."""
        events = self._state_manager.get_event_history()
        if 0 <= event_id < len(events):
            return events[event_id]
        return None

    def get_alerts(
        self,
        page: int = 1,
        page_size: int = 50,
        severity: Optional[str] = None,
        status: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Get security alerts (filtered events)."""
        events = self._state_manager.get_event_history()

        # Filter for alerts
        alerts = []
        for e in events:
            new_status = e.get("new_status", "")
            pred = e.get("prediction", "")
            if new_status in ["WARNING", "SUSPICIOUS", "UNDER_ATTACK", "COMPROMISED"] or pred == "ATTACK":
                alerts.append(e)

        if severity:
            alerts = [a for a in alerts if a.get("severity") == severity]

        total = len(alerts)
        total_pages = (total + page_size - 1) // page_size
        start = (page - 1) * page_size
        end = start + page_size
        items = alerts[start:end]

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
        }