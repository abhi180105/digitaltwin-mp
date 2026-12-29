"""Dependency injection for shared Digital Twin state.

This module provides a singleton pattern for the Digital Twin topology
and state manager to ensure consistent state across API requests.
"""

import threading
from typing import Optional

from digital_twin.topology import create_campus_topology_100, CampusTopology
from digital_twin.state import DigitalTwinStateManager
from ml.predict import FlowPredictor


class TwinStateManager:
    """Singleton manager for the shared Digital Twin state."""

    _instance: Optional["TwinStateManager"] = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._topology: Optional[CampusTopology] = None
        self._state_manager: Optional[DigitalTwinStateManager] = None
        self._flow_predictor: Optional[FlowPredictor] = None
        self._state_lock = threading.RLock()
        self._initialized = True

    def initialize(self) -> None:
        """Initialize the shared topology and state manager."""
        with self._state_lock:
            if self._topology is None:
                self._topology = create_campus_topology_100()
                self._state_manager = DigitalTwinStateManager(self._topology)
                self._flow_predictor = FlowPredictor()
                print(f"Digital Twin initialized: {self._topology.device_count()} devices, {self._topology.edge_count()} connections")

    @property
    def topology(self) -> CampusTopology:
        """Get the shared topology instance."""
        if self._topology is None:
            self.initialize()
        return self._topology

    @property
    def state_manager(self) -> DigitalTwinStateManager:
        """Get the shared state manager instance."""
        if self._state_manager is None:
            self.initialize()
        return self._state_manager

    @property
    def flow_predictor(self) -> FlowPredictor:
        """Get the shared flow predictor instance."""
        if self._flow_predictor is None:
            self.initialize()
        return self._flow_predictor

    def reset(self) -> None:
        """Reset the Digital Twin to initial state."""
        with self._state_lock:
            self._topology = create_campus_topology_100()
            self._state_manager = DigitalTwinStateManager(self._topology)
            # FlowPredictor is stateless, reuse it

    def get_state_lock(self) -> threading.RLock:
        """Get the state lock for synchronized operations."""
        return self._state_lock


# Global instance
_twin_state = TwinStateManager()


def get_twin_state() -> TwinStateManager:
    """FastAPI dependency to get the shared TwinStateManager."""
    return _twin_state


def get_topology() -> "CampusTopology":
    """FastAPI dependency to get the shared topology."""
    return get_twin_state().topology


def get_state_manager() -> DigitalTwinStateManager:
    """FastAPI dependency to get the shared state manager."""
    return get_twin_state().state_manager


def get_flow_predictor() -> FlowPredictor:
    """FastAPI dependency to get the shared flow predictor."""
    return get_twin_state().flow_predictor