import type { TopologyNode, TopologyEdge } from '../types/api';

export type LayoutMode = 'hierarchical' | 'zone' | 'grid';

export interface PositionedNode extends TopologyNode {
  position: { x: number; y: number };
}

/**
 * Calculates non-overlapping node positions for the campus network topology.
 */
export function calculateTopologyLayout(
  nodes: TopologyNode[],
  _edges: TopologyEdge[] = [],
  mode: LayoutMode = 'hierarchical'
): PositionedNode[] {
  if (nodes.length === 0) return [];

  const positions = new Map<string, { x: number; y: number }>();

  if (mode === 'hierarchical') {
    // 6-Tier Campus Network Hierarchy
    // Tier 0: External Gateway
    // Tier 1: Security & Perimeter (Firewalls, IDS, VPN, NAC)
    // Tier 2: Core Routers & Core Infrastructure
    // Tier 3: Data Center Servers (Web, LMS, DB, Auth, DNS, Backup, SIEM, Monitoring)
    // Tier 4: Distribution & Access Switches
    // Tier 5: Endpoints & IoT Devices (grouped into sub-columns by Zone to prevent massive vertical sprawl)

    const tiers: { [key: number]: TopologyNode[] } = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [] };

    nodes.forEach(node => {
      const id = node.id.toUpperCase();
      const type = (node.data.device_type || '').toLowerCase();
      const zone = (node.data.zone || '').toLowerCase();

      if (id.startsWith('EXT') || zone === 'external') {
        tiers[0].push(node);
      } else if (
        id.startsWith('FW') ||
        id.startsWith('IDS') ||
        id.startsWith('VPN') ||
        id.startsWith('NAC') ||
        type.includes('security') ||
        type.includes('firewall') ||
        type.includes('ids') ||
        type.includes('vpn')
      ) {
        tiers[1].push(node);
      } else if (id.startsWith('RTR') || type.includes('router')) {
        tiers[2].push(node);
      } else if (
        id.startsWith('SRV') ||
        id.startsWith('SIEM') ||
        id.startsWith('LOG') ||
        id.startsWith('MON') ||
        type.includes('server') ||
        (zone === 'server room' && !type.includes('switch'))
      ) {
        tiers[3].push(node);
      } else if (
        id.startsWith('SW') ||
        id.startsWith('AS') ||
        id.startsWith('WLC') ||
        type.includes('switch') ||
        type.includes('controller')
      ) {
        tiers[4].push(node);
      } else {
        tiers[5].push(node);
      }
    });

    const X_GAP = 280;
    const Y_GAP = 140;

    // Tier 0 (External)
    tiers[0].forEach((node, i) => {
      positions.set(node.id, { x: 50, y: 350 + i * Y_GAP });
    });

    // Tier 1 (Security Perimeter)
    const t1StartY = Math.max(50, 400 - (tiers[1].length * Y_GAP) / 2);
    tiers[1].forEach((node, i) => {
      positions.set(node.id, { x: 50 + X_GAP, y: t1StartY + i * Y_GAP });
    });

    // Tier 2 (Core Routing)
    const t2StartY = Math.max(50, 400 - (tiers[2].length * Y_GAP) / 2);
    tiers[2].forEach((node, i) => {
      positions.set(node.id, { x: 50 + X_GAP * 2, y: t2StartY + i * Y_GAP });
    });

    // Tier 3 (Data Center Servers) - 2 parallel columns of 11
    const t3BaseX = 50 + X_GAP * 3;
    const t3ColSize = Math.ceil(tiers[3].length / 2);
    tiers[3].forEach((node, i) => {
      const col = Math.floor(i / t3ColSize);
      const row = i % t3ColSize;
      positions.set(node.id, {
        x: t3BaseX + col * 240,
        y: 50 + row * Y_GAP,
      });
    });

    // Tier 4 (Distribution & Access Switches)
    const t4BaseX = t3BaseX + 2 * 240 + 80;
    tiers[4].forEach((node, i) => {
      positions.set(node.id, { x: t4BaseX, y: 50 + i * Y_GAP });
    });

    // Tier 5 (Endpoints & IoT) - Grouped by Zone
    const t5BaseX = t4BaseX + X_GAP;
    const zoneGroups: { [zone: string]: TopologyNode[] } = {};
    tiers[5].forEach(node => {
      const z = node.data.zone || 'Academic Block';
      if (!zoneGroups[z]) zoneGroups[z] = [];
      zoneGroups[z].push(node);
    });

    let currentX = t5BaseX;
    Object.entries(zoneGroups).forEach(([_zone, zoneNodes]) => {
      const cols = Math.ceil(zoneNodes.length / 10) || 1;
      const perCol = Math.ceil(zoneNodes.length / cols);
      zoneNodes.forEach((node, idx) => {
        const col = Math.floor(idx / perCol);
        const row = idx % perCol;
        positions.set(node.id, {
          x: currentX + col * 240,
          y: 50 + row * Y_GAP,
        });
      });
      currentX += cols * 240 + 100;
    });
  } else if (mode === 'zone') {
    // Campus Physical Zone Grouping
    const zones: { [key: string]: TopologyNode[] } = {
      'External': [],
      'Server Room': [],
      'Academic Block': [],
      'Administration Block': [],
      'Hostel Block': [],
      'Campus Perimeter': [],
    };

    // Sort so core infrastructure is at the top of each zone
    const sortedNodes = [...nodes].sort((a, b) => {
      const score = (n: TopologyNode) => {
        const t = (n.data.device_type || '').toLowerCase();
        if (t.includes('router') || t.includes('firewall')) return 0;
        if (t.includes('switch')) return 1;
        if (t.includes('server')) return 2;
        if (t.includes('accesspoint') || t.includes('wlc')) return 3;
        return 4;
      };
      return score(a) - score(b);
    });

    sortedNodes.forEach(n => {
      let z = n.data.zone || 'Academic Block';
      if (z === 'Admin Block') z = 'Administration Block';
      if (!zones[z]) zones[z] = [];
      zones[z].push(n);
    });

    const layoutZone = (
      zoneNodes: TopologyNode[],
      startX: number,
      startY: number,
      cols: number
    ): number => {
      zoneNodes.forEach((node, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        positions.set(node.id, {
          x: startX + col * 240,
          y: startY + row * 140,
        });
      });
      const rows = Math.ceil(zoneNodes.length / cols) || 1;
      return startY + rows * 140 + 120;
    };

    // Left Column: External, Academic Block, Hostel Block
    let leftY = 50;
    leftY = layoutZone(zones['External'], 50, leftY, 2);
    leftY = layoutZone(zones['Academic Block'], 50, leftY, 6);
    leftY = layoutZone(zones['Hostel Block'], 50, leftY, 5);

    // Right Column: Server Room, Administration Block, Campus Perimeter
    let rightY = 50;
    const RIGHT_X = 1650;
    rightY = layoutZone(zones['Server Room'], RIGHT_X, rightY, 5);
    rightY = layoutZone(zones['Administration Block'], RIGHT_X, rightY, 4);
    rightY = layoutZone(zones['Campus Perimeter'], RIGHT_X, rightY, 3);
  } else {
    // Compact Uniform Grid
    const cols = Math.ceil(Math.sqrt(nodes.length * 1.5)) || 1;
    nodes.forEach((node, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      positions.set(node.id, {
        x: 50 + col * 240,
        y: 50 + row * 140,
      });
    });
  }

  return nodes.map(node => {
    const pos = positions.get(node.id) || { x: 50, y: 50 };
    return {
      ...node,
      position: pos,
    };
  });
}

