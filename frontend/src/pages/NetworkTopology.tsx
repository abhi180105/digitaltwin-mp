import { memo, useMemo, useState, useCallback } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  useReactFlow,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Shield,
  Server,
  Router,
  Laptop,
  Cpu,
  HardDrive,
  Building2,
  Maximize2,
  RotateCcw,
} from 'lucide-react';
import { useTopology, useZones, useDevice } from '../hooks';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  Button,
  Card,
  LoadingState,
  ErrorState,
  EmptyState,
  DeviceDetailsPanel,
} from '../components/shared';
import type { TopologyNodeData } from '../types/api';

const CATEGORY_COLORS: Record<string, string> = {
  Security: '#4F8CFF',
  Network: '#38BDF8',
  Server: '#818CF8',
  Endpoint: '#2DD4BF',
  IoT: '#C084FC',
  Building: '#F59E0B',
  Backup: '#94A3B8',
};

const SECURITY_DOT: Record<string, string> = {
  NORMAL: '#22C55E',
  WARNING: '#F59E0B',
  SUSPICIOUS: '#F97316',
  UNDER_ATTACK: '#EF4444',
  COMPROMISED: '#991B1B',
  OFFLINE: '#748399',
};

interface ExtendedNodeData extends TopologyNodeData {
  highlighted?: boolean;
}

type FlowDeviceNode = Node<ExtendedNodeData, 'network_device'>;

function renderCategoryIcon(category: string, color: string) {
  const props = { className: 'h-3.5 w-3.5', style: { color } };
  switch (category) {
    case 'Security':
      return <Shield {...props} />;
    case 'Network':
      return <Router {...props} />;
    case 'Server':
      return <Server {...props} />;
    case 'Endpoint':
      return <Laptop {...props} />;
    case 'IoT':
      return <Cpu {...props} />;
    case 'Building':
      return <Building2 {...props} />;
    case 'Backup':
      return <HardDrive {...props} />;
    default:
      return <Server {...props} />;
  }
}

const NetworkDeviceNode = memo(function NetworkDeviceNode({
  data,
  selected,
}: NodeProps<FlowDeviceNode>) {
  const accentColor = CATEGORY_COLORS[data.category] || '#4F8CFF';
  const securityColor = SECURITY_DOT[data.security_state] || '#748399';
  const isThreatened =
    data.security_state === 'UNDER_ATTACK' || data.security_state === 'COMPROMISED';

  return (
    <div
      className={`w-[172px] rounded-md border bg-panel px-2.5 py-2 transition-colors ${
        selected
          ? 'border-primary-blue ring-2 ring-primary-blue/50 bg-panel-elevated'
          : data.highlighted
          ? 'border-cyan ring-2 ring-cyan/40'
          : isThreatened
          ? 'border-critical-red'
          : 'border-border hover:border-text-muted'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!h-1.5 !w-1.5 !bg-text-muted !border-0" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded"
            style={{ backgroundColor: `${accentColor}22` }}
          >
            {renderCategoryIcon(data.category, accentColor)}
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-text-primary truncate leading-tight">
              {data.name}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="font-mono text-[10px] text-text-muted truncate">
                {data.category || data.device_type}
              </span>
            </div>
          </div>
        </div>
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-panel"
          style={{ backgroundColor: securityColor }}
          title={`Security: ${data.security_state} | Operational: ${data.operational_status}`}
        />
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-1.5 !w-1.5 !bg-text-muted !border-0" />
    </div>
  );
});

const nodeTypes = {
  network_device: NetworkDeviceNode,
};

function computeZoneGridPositions(nodes: FlowDeviceNode[]): FlowDeviceNode[] {
  const groups = new Map<string, FlowDeviceNode[]>();
  for (const node of nodes) {
    const z = node.data.zone || 'Unassigned';
    const arr = groups.get(z) || [];
    arr.push(node);
    groups.set(z, arr);
  }

  // Pack zones into a balanced landscape aspect ratio so fitView keeps nodes large and readable
  const orderedZones = Array.from(groups.keys()).sort(
    (a, b) => (groups.get(b)?.length || 0) - (groups.get(a)?.length || 0)
  );

  const nodeGapX = 188;
  const nodeGapY = 66;
  const positioned: FlowDeviceNode[] = [];

  // Put the largest zone (Academic Block) on the left with 5 columns, and stack medium/small zones on the right
  const primaryZone = orderedZones[0];
  const secondaryZones = orderedZones.slice(1);

  if (primaryZone) {
    const items = groups.get(primaryZone) || [];
    const cols = 5;
    items.forEach((node, idx) => {
      positioned.push({
        ...node,
        position: {
          x: (idx % cols) * nodeGapX,
          y: Math.floor(idx / cols) * nodeGapY,
        },
      });
    });
  }

  // Arrange remaining zones in a 2-column grid to the right of the primary zone
  const rightOriginX = 5 * nodeGapX + 90;
  const subZoneCols = 2;
  const subZoneWidth = 3 * nodeGapX + 70;
  let bandY = 0;

  for (let i = 0; i < secondaryZones.length; i += subZoneCols) {
    const pair = secondaryZones.slice(i, i + subZoneCols);
    let maxRows = 1;
    pair.forEach((zone, colIdx) => {
      const items = groups.get(zone) || [];
      const cols = 3;
      maxRows = Math.max(maxRows, Math.ceil(items.length / cols));
      items.forEach((node, idx) => {
        positioned.push({
          ...node,
          position: {
            x: rightOriginX + colIdx * subZoneWidth + (idx % cols) * nodeGapX,
            y: bandY + Math.floor(idx / cols) * nodeGapY,
          },
        });
      });
    });
    bandY += maxRows * nodeGapY + 56;
  }

  return positioned;
}

function TopologyCanvas() {
  const { fitView } = useReactFlow();
  const { data: topology, isLoading, isError, refetch, isFetching } = useTopology();
  const { data: zones } = useZones();

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [securityFilter, setSecurityFilter] = useState('');
  const [layoutMode, setLayoutMode] = useState<'zone_grid' | 'backend'>('zone_grid');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const { data: selectedDevice, isLoading: deviceLoading } = useDevice(selectedDeviceId || undefined);

  const rawNodes: FlowDeviceNode[] = useMemo(() => {
    if (!topology?.nodes) return [];
    const q = search.trim().toLowerCase();
    const mapped: FlowDeviceNode[] = topology.nodes.map((n) => {
      const matchesSearch = Boolean(
        q &&
          (n.id.toLowerCase().includes(q) ||
            n.data.name.toLowerCase().includes(q) ||
            n.data.ip_address.toLowerCase().includes(q))
      );
      return {
        id: n.id,
        type: 'network_device',
        position: n.position,
        data: { ...n.data, highlighted: matchesSearch },
      };
    });
    return layoutMode === 'zone_grid' ? computeZoneGridPositions(mapped) : mapped;
  }, [topology, search, layoutMode]);

  const categories = useMemo(
    () => [...new Set(rawNodes.map((n) => n.data.category).filter(Boolean))].sort(),
    [rawNodes]
  );

  const securityStates = useMemo(
    () => [...new Set(rawNodes.map((n) => n.data.security_state).filter(Boolean))].sort(),
    [rawNodes]
  );

  const zoneNames = useMemo(
    () =>
      zones && zones.length > 0
        ? zones.map((z) => z.zone).sort()
        : [...new Set(rawNodes.map((n) => n.data.zone).filter(Boolean))].sort(),
    [zones, rawNodes]
  );

  const filteredNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawNodes.filter((n) => {
      if (zoneFilter && n.data.zone !== zoneFilter) return false;
      if (categoryFilter && n.data.category !== categoryFilter) return false;
      if (securityFilter && n.data.security_state !== securityFilter) return false;
      if (q) {
        const matches =
          n.id.toLowerCase().includes(q) ||
          n.data.name.toLowerCase().includes(q) ||
          n.data.ip_address.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [rawNodes, search, zoneFilter, categoryFilter, securityFilter]);

  // Backend NetworkX DiGraph emits bidirectional directed edges (A->B and B->A for each physical link).
  // Deduplicate undirected pairs for readable rendering while reporting both logical link count and directed edge count.
  const { visibleEdges, totalPhysicalLinks, totalDirectedEdges } = useMemo(() => {
    if (!topology?.edges) {
      return { visibleEdges: [] as Edge[], totalPhysicalLinks: 0, totalDirectedEdges: 0 };
    }
    const allUndirected = new Set<string>();
    for (const edge of topology.edges) {
      allUndirected.add([edge.source, edge.target].sort().join('--'));
    }

    const visibleIds = new Set(filteredNodes.map((n) => n.id));
    const seenVisible = new Set<string>();
    const result: Edge[] = [];

    for (const edge of topology.edges) {
      if (!visibleIds.has(edge.source) || !visibleIds.has(edge.target)) continue;
      const pairKey = [edge.source, edge.target].sort().join('--');
      if (seenVisible.has(pairKey)) continue;
      seenVisible.add(pairKey);
      result.push({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        style: { stroke: '#29384D', strokeWidth: 1.25 },
      });
    }

    return {
      visibleEdges: result,
      totalPhysicalLinks: topology.metadata.connection_count || allUndirected.size,
      totalDirectedEdges: topology.edges.length,
    };
  }, [topology, filteredNodes]);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: FlowDeviceNode) => {
    setSelectedDeviceId(node.id);
  }, []);

  const handleClearFilters = () => {
    setSearch('');
    setZoneFilter('');
    setCategoryFilter('');
    setSecurityFilter('');
  };

  const hasFilters = Boolean(search || zoneFilter || categoryFilter || securityFilter);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Network Topology"
          subtitle="Interactive campus network graph from Digital Twin backend"
        />
        <LoadingState label="Loading campus network topology..." />
      </div>
    );
  }

  if (isError || !topology) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Network Topology"
          subtitle="Interactive campus network graph from Digital Twin backend"
          onRefresh={() => refetch()}
        />
        <ErrorState
          title="Failed to load network topology"
          message="Could not retrieve topology nodes and edges from the FastAPI backend."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Network Topology"
        subtitle={`${filteredNodes.length} of ${topology.metadata.device_count} devices · ${visibleEdges.length} of ${totalPhysicalLinks} bidirectional links (${totalDirectedEdges} directed edges)`}
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLayoutMode((m) => (m === 'zone_grid' ? 'backend' : 'zone_grid'));
                window.setTimeout(() => fitView({ padding: 0.12, duration: 250 }), 50);
              }}
            >
              {layoutMode === 'zone_grid' ? 'Zone Grid Layout' : 'Backend Coordinates'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fitView({ padding: 0.12, duration: 250 })}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fit to Screen</span>
            </Button>
          </div>
        }
      />

      {/* Compact Filter Toolbar */}
      <Card>
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, ID, or IP..."
          />
          <FilterDropdown
            value={zoneFilter}
            onChange={setZoneFilter}
            placeholder="All Zones"
            options={zoneNames.map((z) => ({ value: z, label: z }))}
          />
          <FilterDropdown
            value={categoryFilter}
            onChange={setCategoryFilter}
            placeholder="All Categories"
            options={categories.map((c) => ({ value: c, label: c }))}
          />
          <FilterDropdown
            value={securityFilter}
            onChange={setSecurityFilter}
            placeholder="All Security States"
            options={securityStates.map((s) => ({ value: s, label: s.replace(/_/g, ' ') }))}
          />
          <div className="flex items-center justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              disabled={!hasFilters}
              className="w-full sm:w-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Canvas + Right Details Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={selectedDeviceId ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <div className="relative h-[calc(100vh-310px)] min-h-[450px] max-h-[620px] w-full overflow-hidden rounded-lg border border-border bg-background">
            {filteredNodes.length === 0 ? (
              <div className="flex h-full items-center justify-center p-6">
                <EmptyState
                  title="No matching devices"
                  description="No topology nodes match the active search or filter criteria."
                  action={
                    <Button variant="outline" size="sm" onClick={handleClearFilters}>
                      Clear Filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <ReactFlow
                nodes={filteredNodes}
                edges={visibleEdges}
                nodeTypes={nodeTypes}
                onNodeClick={handleNodeClick}
                fitView
                fitViewOptions={{ padding: 0.12 }}
                minZoom={0.15}
                maxZoom={2}
                onlyRenderVisibleElements
              >
                <Background color="#29384D" gap={24} size={1} />
                <Controls showInteractive={false} />
                <MiniMap
                  nodeStrokeWidth={2}
                  pannable
                  zoomable
                  style={{ width: 150, height: 96 }}
                  bgColor="#141F32"
                  maskColor="rgba(11, 16, 32, 0.78)"
                  nodeColor={(node) =>
                    SECURITY_DOT[(node.data as TopologyNodeData)?.security_state] || '#4F8CFF'
                  }
                />
              </ReactFlow>
            )}
          </div>
        </div>

        {selectedDeviceId && (
          <div className="lg:col-span-4 h-[600px]">
            {deviceLoading ? (
              <LoadingState label="Loading device details..." className="h-full" />
            ) : selectedDevice ? (
              <DeviceDetailsPanel
                device={selectedDevice}
                onClose={() => setSelectedDeviceId(null)}
              />
            ) : (
              <ErrorState
                title="Device details unavailable"
                message={`Could not load details for ${selectedDeviceId}.`}
              />
            )}
          </div>
        )}
      </div>

      {/* Properly Organized Multi-Section Legend */}
      <Card>
        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Device Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 rounded border border-border bg-panel-secondary/60 px-2.5 py-1 text-xs text-text-secondary"
                >
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />
                  {cat}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Security States
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SECURITY_DOT).map(([state, color]) => (
                <span
                  key={state}
                  className="inline-flex items-center gap-1.5 rounded border border-border bg-panel-secondary/60 px-2.5 py-1 text-xs text-text-secondary"
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  {state.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function NetworkTopology() {
  return (
    <ReactFlowProvider>
      <TopologyCanvas />
    </ReactFlowProvider>
  );
}
