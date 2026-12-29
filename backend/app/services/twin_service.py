"""Twin service for topology and state management."""

from typing import List, Dict, Any, Optional
from datetime import datetime

from digital_twin.topology import CampusTopology, create_campus_topology_100
from digital_twin.state import DigitalTwinStateManager
from digital_twin.devices import Device


class TwinService:
    """Service for managing the shared Digital Twin topology and state."""

    def __init__(self, topology, state_manager):
        self._topology = topology
        self._state_manager = state_manager

    @property
    def topology(self):
        return self._topology

    @property
    def state_manager(self):
        return self._state_manager

    def get_all_devices(self):
        return self._topology.all_devices()

    def get_device(self, device_id):
        return self._topology.get_device(device_id)

    def get_device_by_ip(self, ip_address):
        return self._topology.get_device_by_ip(ip_address)

    def get_devices_paginated(self, page=1, page_size=20, search=None, category=None, device_type=None, zone=None, operational_status=None, security_state=None, vlan=None, sort_by='device_id', sort_order='asc'):
        devices = self._topology.all_devices()
        if search:
            search_lower = search.lower()
            devices = [d for d in devices if search_lower in d.device_id.lower() or search_lower in d.name.lower()]
        if category: devices = [d for d in devices if d.category == category]
        if device_type: devices = [d for d in devices if d.device_type == device_type]
        if zone: devices = [d for d in devices if d.zone == zone]
        if operational_status: devices = [d for d in devices if d.operational_status == operational_status]
        if security_state: devices = [d for d in devices if d.security_state == security_state]
        if vlan: devices = [d for d in devices if d.vlan == vlan]
        reverse = sort_order.lower() == 'desc'
        if sort_by == 'device_id': devices.sort(key=lambda d: d.device_id, reverse=reverse)
        elif sort_by == 'name': devices.sort(key=lambda d: d.name, reverse=reverse)
        elif sort_by == 'risk_score': devices.sort(key=lambda d: d.risk_score, reverse=reverse)
        elif sort_by == 'ip_address': devices.sort(key=lambda d: d.ip_address, reverse=reverse)
        elif sort_by == 'device_type': devices.sort(key=lambda d: d.device_type, reverse=reverse)
        elif sort_by == 'zone': devices.sort(key=lambda d: d.zone, reverse=reverse)
        total = len(devices); total_pages = (total + page_size - 1) // page_size
        start = (page - 1) * page_size; end = start + page_size; items = devices[start:end]
        return {'items': [d.to_dict() for d in items], 'total': total, 'page': page, 'page_size': page_size, 'total_pages': total_pages}

    def get_device_detail(self, device_id):
        device = self._topology.get_device(device_id)
        neighbors = self._topology.get_neighbors(device_id)
        device_dict = device.to_dict()
        device_dict['connected_devices'] = [n.device_id for n in neighbors]
        events = self._state_manager.get_event_history(limit=10)
        device_events = [e for e in events if e.get('device_id') == device_id]
        device_dict['recent_events'] = device_events[:5]
        return device_dict

    def get_topology_data(self):
        fixed_positions = self._get_fixed_positions()
        nodes = []
        zone_counters = {}
        for device in self._topology.all_devices():
            if device.device_id in fixed_positions:
                pos = fixed_positions[device.device_id]
                x_coord, y_coord = pos[0] * 200, pos[1] * 120
            else:
                z = device.zone or "Academic Block"
                idx = zone_counters.get(z, 0)
                zone_counters[z] = idx + 1
                col = idx % 5
                row = idx // 5
                zone_offsets = {
                    "External": (50, 50),
                    "Server Room": (450, 50),
                    "Academic Block": (50, 600),
                    "Administration Block": (1200, 600),
                    "Admin Block": (1200, 600),
                    "Hostel Block": (50, 1300),
                    "Campus Perimeter": (1200, 1300),
                }
                base_x, base_y = zone_offsets.get(z, (50, 1500))
                x_coord, y_coord = base_x + col * 220, base_y + row * 140

            nodes.append({
                'id': device.device_id,
                'type': 'network_device',
                'position': {'x': x_coord, 'y': y_coord},
                'data': {
                    'name': device.name,
                    'device_type': device.device_type,
                    'category': device.category,
                    'zone': device.zone,
                    'ip_address': device.ip_address,
                    'operational_status': device.operational_status,
                    'security_state': device.security_state,
                    'risk_score': device.risk_score
                }
            })
        edges = []; edge_id = 0
        for src, dst, attrs in self._topology.graph.edges(data=True):
            edges.append({'id': f'edge-{edge_id}', 'source': src, 'target': dst}); edge_id += 1
        return {'nodes': nodes, 'edges': edges, 'metadata': {'device_count': self._topology.device_count(), 'connection_count': self._topology.edge_count()}}

    def _get_fixed_positions(self):
        return {'EXT-01': (0, 5), 'FW-01': (2, 5), 'IDS-01': (2, 6.5), 'RTR-01': (4, 5), 'RTR-02': (4, 3.5), 'SRV-LMS': (6, 8), 'SRV-WEB': (6, 6.5), 'SRV-DB': (6, 5), 'SRV-AUTH': (6, 3.5), 'SRV-FILE': (6, 2), 'SRV-DNS': (6, 1), 'SRV-DHCP': (6, 0.5), 'SRV-APP': (6, -0.5), 'SRV-BACKUP': (6, -1.5), 'SRV-VIRT-01': (6, -2.5), 'SRV-VIRT-02': (6, -3.5), 'SRV-WEB-02': (6, -4.5), 'SW-ACAD': (8, 8), 'SW-ACAD-BK': (8, 7), 'SW-ADMIN': (8, 3), 'SW-ADMIN-BK': (8, 2), 'SW-HOSTEL': (8, -1), 'SW-HOSTEL-BK': (8, -2), 'AS-ACAD-01': (7, 9), 'AS-ACAD-02': (7, 8.5), 'AS-ACAD-03': (7, 8), 'FAC-PC01': (10, 9), 'FAC-PC02': (10, 8), 'STU-PC01': (10, 7), 'CCTV-01': (10, 6), 'RFID-01': (10, 5), 'AP-ACAD': (10, 4), 'SW-ADMIN': (8, 3), 'ADMIN-PC01': (10, 3), 'ADMIN-SRV': (10, 2), 'ACS-01': (10, 1), 'SW-HOSTEL': (8, -1), 'STU-DEV01': (10, -0.5), 'STU-DEV02': (10, -1.5), 'AP-HOSTEL': (10, -2.5), 'IOT-HOSTEL': (10, -3.5), 'CCTV-02': (10, -4.5)}

    def get_zones(self):
        zones = {}
        for device in self._topology.all_devices():
            zone = device.zone or 'Unknown'
            if zone not in zones: zones[zone] = {'zone': zone, 'device_count': 0, 'categories': {}, 'operational_distribution': {}, 'security_distribution': {}, 'risk_scores': []}
            z = zones[zone]; z['device_count'] += 1; z['categories'][device.category] = z['categories'].get(device.category, 0) + 1; z['operational_distribution'][device.operational_status] = z['operational_distribution'].get(device.operational_status, 0) + 1; z['security_distribution'][device.security_state] = z['security_distribution'].get(device.security_state, 0) + 1; z['risk_scores'].append(device.risk_score)
        result = []
        for zone_name, data in zones.items():
            avg_risk = sum(data['risk_scores']) / len(data['risk_scores']) if data['risk_scores'] else 0
            result.append({'zone': zone_name, 'device_count': data['device_count'], 'categories': data['categories'], 'operational_distribution': data['operational_distribution'], 'security_distribution': data['security_distribution'], 'avg_risk_score': round(avg_risk, 4)})
        return result

    def get_device_types(self):
        types = {}
        for device in self._topology.all_devices():
            dt = device.device_type
            if dt not in types: types[dt] = {'device_type': dt, 'count': 0, 'zones': {}}
            types[dt]['count'] += 1; types[dt]['zones'][device.zone] = types[dt]['zones'].get(device.zone, 0) + 1
        return list(types.values())

    def get_overview(self):
        devices = self._topology.all_devices()
        total = len(devices)
        online = sum(1 for d in devices if d.operational_status == 'ONLINE')
        offline = sum(1 for d in devices if d.operational_status == 'OFFLINE')
        maintenance = sum(1 for d in devices if d.operational_status == 'MAINTENANCE')
        by_category = {}
        by_zone = {}
        security_dist = {}
        risk_scores = []
        high_risk = 0
        for d in devices:
            by_category[d.category] = by_category.get(d.category, 0) + 1
            by_zone[d.zone] = by_zone.get(d.zone, 0) + 1
            security_dist[d.security_state] = security_dist.get(d.security_state, 0) + 1
            risk_scores.append(d.risk_score)
            if d.risk_score >= 0.8:
                high_risk += 1
        events = self._state_manager.get_event_history()
        critical_alerts = sum(1 for e in events if e.get('severity') == 'critical' or e.get('new_status') in ['UNDER_ATTACK', 'COMPROMISED'])
        zone_risk = {}
        for zone in by_zone:
            zone_devices = [d for d in devices if d.zone == zone]
            if zone_devices:
                zone_risk[zone] = sum(d.risk_score for d in zone_devices) / len(zone_devices)
        return {
            'total_devices': total,
            'online_devices': online,
            'offline_devices': offline,
            'maintenance_devices': maintenance,
            'devices_by_category': by_category,
            'devices_by_zone': by_zone,
            'security_distribution': security_dist,
            'total_connections': self._topology.edge_count(),
            'total_events': len(events),
            'critical_alerts': critical_alerts,
            'avg_risk_score': round(sum(risk_scores) / len(risk_scores), 4) if risk_scores else 0,
            'high_risk_devices': high_risk,
            'zone_risk_distribution': {k: round(v, 4) for k, v in zone_risk.items()}
        }

    def update_device_status(self, device_id, new_status, reason=''): return self._state_manager.update_device_state(device_id, new_status, reason=reason)
    def update_risk_score(self, device_id, score, reason='', auto_transition=True): return self._state_manager.update_risk_score(device_id, score, reason=reason, auto_transition=auto_transition)
    def record_anomaly(self, device_id, risk_score, prediction, confidence, source_ip=None): return self._state_manager.record_anomaly(device_id, risk_score, prediction, confidence, source_ip)
    def reset_device(self, device_id, reason='Manual reset'): return self._state_manager.reset_device(device_id, reason)
    def reset_all(self):
        from digital_twin.topology import create_campus_topology_100; from digital_twin.state import DigitalTwinStateManager
        self._topology = create_campus_topology_100(); self._state_manager = DigitalTwinStateManager(self._topology)
        return {'success': True, 'message': 'Digital Twin reset to initial state', 'device_count': self._topology.device_count(), 'connection_count': self._topology.edge_count()}

    def get_events(self, page=1, page_size=50, event_type=None, severity=None, device_id=None, start_time=None, end_time=None, sort_by='timestamp', sort_order='desc'):
        from datetime import datetime; events = self._state_manager.get_event_history()
        if event_type: events = [e for e in events if e.get('event_type') == event_type]
        if severity: events = [e for e in events if e.get('severity') == severity]
        if device_id: events = [e for e in events if e.get('device_id') == device_id]
        if start_time: events = [e for e in events if datetime.fromisoformat(e['timestamp']) >= start_time]
        if end_time: events = [e for e in events if datetime.fromisoformat(e['timestamp']) <= end_time]
        reverse = sort_order.lower() == 'desc'; events.sort(key=lambda e: e.get(sort_by, ''), reverse=reverse)
        total = len(events); total_pages = (total + 50 - 1) // 50; start = (page - 1) * page_size; end = start + page_size; items = events[start:end]
        return {'items': items, 'total': total, 'page': page, 'page_size': page_size, 'total_pages': total_pages}

    def get_event(self, event_id):
        events = self._state_manager.get_event_history()
        if 0 <= event_id < len(events): return events[event_id]; return None

    def get_alerts(self, page=1, page_size=50, severity=None, status=None):
        events = self._state_manager.get_event_history()
        alerts = []
        for e in events:
            new_status = e.get('new_status', '')
            pred = e.get('prediction', '')
            if new_status in ['WARNING', 'SUSPICIOUS', 'UNDER_ATTACK', 'COMPROMISED'] or pred == 'ATTACK':
                alerts.append(e)
        if severity:
            alerts = [a for a in alerts if a.get('severity') == severity]
        total = len(alerts)
        total_pages = (total + 50 - 1) // 50
        start = (page - 1) * page_size
        end = start + page_size
        items = alerts[start:end]
        return {'items': items, 'total': total, 'page': page, 'page_size': page_size, 'total_pages': total_pages}

    def get_compromised_devices(self):
        return self._state_manager.get_compromised_devices()
