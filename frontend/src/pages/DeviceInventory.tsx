import { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Server,
} from 'lucide-react';
import { useDevices, useDevice, useZones, useOverview } from '../hooks';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  StatusBadge,
  Button,
  Card,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  LoadingState,
  ErrorState,
  EmptyState,
  DeviceDetailsPanel,
} from '../components/shared';
import type { DeviceFilterParams } from '../types/api';

const CATEGORIES = ['Network', 'Server', 'Endpoint', 'IoT', 'Security', 'Building', 'Backup'];
const OPERATIONAL_STATUSES = ['ONLINE', 'OFFLINE', 'MAINTENANCE'];
const SECURITY_STATES = ['NORMAL', 'WARNING', 'SUSPICIOUS', 'UNDER_ATTACK', 'COMPROMISED', 'OFFLINE'];

type SortField = 'device_id' | 'name' | 'zone' | 'ip_address';

export function DeviceInventory() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [zone, setZone] = useState('');
  const [operationalStatus, setOperationalStatus] = useState('');
  const [securityState, setSecurityState] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('device_id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const pageSize = 20;

  const filters: DeviceFilterParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      category: category || undefined,
      zone: zone || undefined,
      operational_status: operationalStatus || undefined,
      security_state: securityState || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
      page,
      page_size: pageSize,
    }),
    [search, category, zone, operationalStatus, securityState, sortBy, sortOrder, page]
  );

  const { data: overview } = useOverview();
  const { data, isLoading, isError, refetch, isFetching } = useDevices(filters);
  const { data: zones } = useZones();
  const { data: selectedDevice, isLoading: detailLoading } = useDevice(selectedDeviceId || undefined);

  const zoneOptions = useMemo(() => {
    const names = zones ? zones.map((z) => z.zone) : [];
    return [...names].sort().map((z) => ({ value: z, label: z }));
  }, [zones]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortBy !== field) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortOrder === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-primary-blue" />
    ) : (
      <ArrowDown className="h-3 w-3 text-primary-blue" />
    );
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setZone('');
    setOperationalStatus('');
    setSecurityState('');
    setPage(1);
  };

  const hasFilters = Boolean(search || category || zone || operationalStatus || securityState);
  const devices = data?.items || [];
  const total = data?.total || 0;
  const totalPages = data?.total_pages || 1;

  const stats = overview?.stats;
  const underAttackCount = stats
    ? (stats.security_distribution.UNDER_ATTACK || 0) + (stats.security_distribution.COMPROMISED || 0)
    : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Device Inventory"
        subtitle="Managed campus assets and their operational and security posture."
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
      />

      {/* Compact Inventory Summary Strip */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-panel px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Total Devices</span>
            <span className="font-mono text-base font-semibold text-text-primary tabular-nums">
              {stats.total_devices}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-panel px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Online</span>
            <span className="font-mono text-base font-semibold text-success-green tabular-nums">
              {stats.online_devices}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-panel px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Offline</span>
            <span className="font-mono text-base font-semibold text-text-muted tabular-nums">
              {stats.offline_devices}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-panel px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Under Attack</span>
            <span
              className={`font-mono text-base font-semibold tabular-nums ${
                underAttackCount > 0 ? 'text-critical-red' : 'text-text-primary'
              }`}
            >
              {underAttackCount}
            </span>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <Card>
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-6">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search name or ID..."
            className="lg:col-span-2"
          />
          <FilterDropdown
            value={category}
            onChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
            placeholder="All Categories"
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <FilterDropdown
            value={zone}
            onChange={(v) => {
              setZone(v);
              setPage(1);
            }}
            placeholder="All Zones"
            options={zoneOptions}
          />
          <FilterDropdown
            value={operationalStatus}
            onChange={(v) => {
              setOperationalStatus(v);
              setPage(1);
            }}
            placeholder="All Operational"
            options={OPERATIONAL_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          <div className="flex items-center gap-2">
            <FilterDropdown
              value={securityState}
              onChange={(v) => {
                setSecurityState(v);
                setPage(1);
              }}
              placeholder="All Security"
              options={SECURITY_STATES.map((s) => ({ value: s, label: s.replace(/_/g, ' ') }))}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={clearFilters}
              disabled={!hasFilters}
              title="Clear filters"
              aria-label="Clear filters"
              className="shrink-0 h-9 w-9"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Table + Side Details Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={selectedDeviceId ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {isLoading ? (
            <LoadingState label="Loading device inventory..." />
          ) : isError ? (
            <ErrorState
              title="Failed to load device inventory"
              message="Could not retrieve devices from the FastAPI backend."
              onRetry={() => refetch()}
            />
          ) : devices.length === 0 ? (
            <EmptyState
              icon={Server}
              title="No devices found"
              description={
                hasFilters
                  ? 'No devices match your active search or filter criteria.'
                  : 'No devices were returned by the backend.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto max-h-[640px] scrollbar-thin">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-panel-secondary">
                    <TableRow className="hover:bg-panel-secondary">
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        <button
                          type="button"
                          onClick={() => handleSort('name')}
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary"
                        >
                          Device {renderSortIcon('name')}
                        </button>
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        <button
                          type="button"
                          onClick={() => handleSort('device_id')}
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary"
                        >
                          Device ID {renderSortIcon('device_id')}
                        </button>
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        Category
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        <button
                          type="button"
                          onClick={() => handleSort('zone')}
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary"
                        >
                          Zone {renderSortIcon('zone')}
                        </button>
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        <button
                          type="button"
                          onClick={() => handleSort('ip_address')}
                          className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary"
                        >
                          IP Address {renderSortIcon('ip_address')}
                        </button>
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        Operating System
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        Operational Status
                      </TableHead>
                      <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">
                        Security State
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {devices.map((device) => {
                      const isSelected = selectedDeviceId === device.device_id;
                      return (
                        <TableRow
                          key={device.device_id}
                          onClick={() => setSelectedDeviceId(device.device_id)}
                          data-state={isSelected ? 'selected' : undefined}
                          className={`cursor-pointer ${isSelected ? 'bg-panel-elevated/80' : ''}`}
                        >
                          <TableCell className="px-3 py-2.5 whitespace-nowrap">
                            <div className="text-[13px] font-medium text-text-primary">
                              {device.name}
                            </div>
                            <div className="text-[11px] text-text-muted">{device.device_type}</div>
                          </TableCell>
                          <TableCell className="px-3 py-2.5 font-mono text-xs text-primary-blue whitespace-nowrap">
                            {device.device_id}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 text-xs text-text-secondary whitespace-nowrap">
                            {device.category || (
                              <span className="text-text-muted">Unassigned</span>
                            )}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 text-xs text-text-secondary whitespace-nowrap">
                            {device.zone || device.location}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 font-mono text-xs whitespace-nowrap">
                            <div className="text-text-primary">{device.ip_address}</div>
                            {device.subnet && (
                              <div className="text-[10px] text-text-muted">{device.subnet}</div>
                            )}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 text-xs text-text-secondary max-w-[160px] truncate">
                            {device.operating_system || (
                              <span className="text-text-muted">Not reported</span>
                            )}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 whitespace-nowrap">
                            <StatusBadge kind="operational" value={device.operational_status} />
                          </TableCell>
                          <TableCell className="px-3 py-2.5 whitespace-nowrap">
                            <StatusBadge kind="security" value={device.security_state} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-text-secondary bg-panel-secondary/30">
                <span className="tabular-nums">
                  Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} devices
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </Button>
                  <span className="px-2 font-mono tabular-nums text-text-primary">
                    {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        {selectedDeviceId && (
          <div className="lg:col-span-4 lg:sticky lg:top-20 lg:h-[calc(100vh-130px)]">
            {detailLoading ? (
              <LoadingState label="Loading device details..." className="h-full" />
            ) : selectedDevice ? (
              <DeviceDetailsPanel
                device={selectedDevice}
                onClose={() => setSelectedDeviceId(null)}
              />
            ) : (
              <ErrorState
                title="Unable to load device"
                message={`Could not fetch details for ${selectedDeviceId}.`}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
