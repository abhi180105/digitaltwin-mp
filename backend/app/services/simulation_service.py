"""Simulation service for attack simulations."""

from typing import Dict, Any, List, Optional

from digital_twin.demo import ATTACK_SCENARIOS, run_attack_demo, get_attack_scenario, reset_demo_state
from digital_twin.topology import CampusTopology
from digital_twin.state import DigitalTwinStateManager


class SimulationService:
    """Service for managing attack simulations."""

    def __init__(self, topology: CampusTopology, state_manager: "DigitalTwinStateManager"):
        self._topology = topology
        self._state_manager = state_manager

    def get_scenarios(self) -> List[Dict[str, Any]]:
        """Get all available attack scenarios."""
        return [
            {
                "id": key,
                "name": value["name"],
                "description": value["description"],
                "risk_base": value["risk_base"],
                "confidence_base": value["confidence_base"],
                "traffic_pattern": value["traffic_pattern"],
            }
            for key, value in ATTACK_SCENARIOS.items()
        ]

    def run_simulation(
        self,
        scenario: str,
        target_device_id: str,
        num_flows: int = 10
    ) -> Dict[str, Any]:
        """Run an attack simulation."""
        scenario_id = scenario.value if hasattr(scenario, "value") else str(scenario)

        # Validate scenario
        if scenario_id not in ATTACK_SCENARIOS:
            raise ValueError(f"Unknown scenario: {scenario_id}")

        # Validate target device
        try:
            self._topology.get_device(target_device_id)
        except KeyError:
            raise ValueError(f"Device '{target_device_id}' not found")

        before_count = len(self._state_manager.get_event_history(limit=10000))

        # Run the simulation
        result = run_attack_demo(
            attack_type=scenario_id,
            target_device_id=target_device_id,
            topo=self._topology,
            mgr=self._state_manager,
            num_flows=num_flows
        )

        # Normalize response to match SimulationResult schema
        result["scenario"] = str(result.get("attack_type", scenario_id))
        all_events = self._state_manager.get_event_history(limit=10000)
        new_events = all_events[before_count:] if len(all_events) > before_count else []
        result["events"] = [e for e in new_events if e.get("device_id") == target_device_id][:20]

        return result

    def reset(self) -> None:
        """Reset simulation state."""
        reset_demo_state(self._state_manager, self._topology)