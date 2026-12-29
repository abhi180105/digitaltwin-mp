import { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ShieldCheck,
  Activity,
  Clock,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useEvents, useAlerts } from '../hooks';
import {
  PageHeader,
  StatCard,
  SeverityBadge,
  StatusBadge,
  SearchInput,
  FilterDropdown,
  Button,
  Card,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  LoadingState,
  ErrorState,
  EmptyState,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../components/shared';
import { formatRelativeTime, formatTimestamp } from '../utils/format';
import type { Event, EventFilterParams, AlertFilterParams } from '../types/api';

const SEVERITIES = ['critical', 'warning', 'info'];
const EVENT_TYPES = ['anomaly', 'state_change', 'simulation', 'risk_update', 'reset'];

export function ThreatMonitoring() {
  const [activeTab, setActiveTab] = useState<'alerts' | 'events'>('alerts');
  const [severity, setSeverity] = useState('');
  const [eventType, setEventType] = useState('');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const pageSize = 25;

  const alertFilters: AlertFilterParams = useMemo(
    () => ({
      severity: severity || undefined,
      page,
      page_size: pageSize,
    }),
    [severity, page]
  );

  const eventFilters: EventFilterParams = useMemo(
    () => ({
      severity: severity || undefined,
      event_type: eventType || undefined,
      sort_by: 'timestamp',
      sort_order: sortOrder,
      page,
      page_size: pageSize,
    }),
    [severity, eventType, sortOrder, page]
  );

  const {
    data: alertsData,
    isLoading: alertsLoading,
    isError: alertsError,
    refetch: refetchAlerts,
    isFetching: alertsFetching,
  } = useAlerts(alertFilters);

  const {
    data: eventsData,
    isLoading: eventsLoading,
    isError: eventsError,
    refetch: refetchEvents,
    isFetching: eventsFetching,
  } = useEvents(eventFilters);

  const rawAlerts = useMemo(() => alertsData?.items ?? [], [alertsData]);
  const rawEvents = useMemo(() => eventsData?.items ?? [], [eventsData]);

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawAlerts.filter((a) => {
      if (eventType && a.event_type !== eventType) return false;
      if (!q) return true;
      return (
        a.device_name.toLowerCase().includes(q) ||
        a.device_id.toLowerCase().includes(q) ||
        a.message.toLowerCase().includes(q) ||
        a.event_type.toLowerCase().includes(q)
      );
    });
  }, [rawAlerts, eventType, search]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawEvents;
    return rawEvents.filter(
      (e) =>
        e.device_name.toLowerCase().includes(q) ||
        e.device_id.toLowerCase().includes(q) ||
        e.message.toLowerCase().includes(q) ||
        e.event_type.toLowerCase().includes(q)
    );
  }, [rawEvents, search]);

  const summaryCounts = useMemo(() => {
    const source = rawEvents.length > 0 ? rawEvents : rawAlerts;
    let critical = 0;
    let warning = 0;
    for (const item of source) {
      if (item.severity === 'critical') critical += 1;
      else if (item.severity === 'warning') warning += 1;
    }
    return {
      totalAlerts: alertsData?.total ?? rawAlerts.length,
      totalEvents: eventsData?.total ?? rawEvents.length,
      critical,
      warning,
    };
  }, [rawEvents, rawAlerts, alertsData, eventsData]);

  const clearFilters = () => {
    setSeverity('');
    setEventType('');
    setSearch('');
    setPage(1);
  };

  const hasFilters = Boolean(severity || eventType || search);
  const currentTotalPages =
    activeTab === 'alerts' ? alertsData?.total_pages || 1 : eventsData?.total_pages || 1;
  const currentTotal =
    activeTab === 'alerts' ? alertsData?.total || 0 : eventsData?.total || 0;

  const handleRefresh = () => {
    refetchAlerts();
    refetchEvents();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Threat Monitoring"
        subtitle="Real-time security alerts, anomaly detections, and Digital Twin event console."
        onRefresh={handleRefresh}
        isRefreshing={alertsFetching || eventsFetching}
      />

      {/* Four Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Alerts"
          value={summaryCounts.totalAlerts}
          subtext="Critical & warning alerts"
          icon={AlertTriangle}
          tone={summaryCounts.totalAlerts > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Critical Events"
          value={summaryCounts.critical}
          subtext="In current query window"
          icon={AlertTriangle}
          tone={summaryCounts.critical > 0 ? 'critical' : 'default'}
        />
        <StatCard
          label="Warning Events"
          value={summaryCounts.warning}
          subtext="In current query window"
          icon={Activity}
          tone={summaryCounts.warning > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Total Recorded Events"
          value={summaryCounts.totalEvents}
          subtext="Across all event types"
          icon={Clock}
          tone="primary"
        />
      </div>

      {/* Filter Toolbar */}
      <Card>
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search device, ID, or message..."
            className="lg:col-span-2"
          />
          <FilterDropdown
            value={severity}
            onChange={(v) => {
              setSeverity(v);
              setPage(1);
            }}
            placeholder="All Severities"
            options={SEVERITIES.map((s) => ({ value: s, label: s.toUpperCase() }))}
          />
          <FilterDropdown
            value={eventType}
            onChange={(v) => {
              setEventType(v);
              setPage(1);
            }}
            placeholder="All Event Types"
            options={EVENT_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
          />
          <div className="flex items-center gap-2">
            <FilterDropdown
              value={sortOrder}
              onChange={(v) => {
                setSortOrder(v === 'asc' ? 'asc' : 'desc');
                setPage(1);
              }}
              options={[
                { value: 'desc', label: 'Newest First' },
                { value: 'asc', label: 'Oldest First' },
              ]}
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

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val === 'events' ? 'events' : 'alerts');
          setPage(1);
        }}
        className="w-full"
      >
        <TabsList className="bg-panel border border-border">
          <TabsTrigger value="alerts">
            Active Alerts ({alertsData?.total ?? 0})
          </TabsTrigger>
          <TabsTrigger value="events">
            Event Timeline ({eventsData?.total ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="mt-4">
          {alertsLoading ? (
            <LoadingState label="Loading security alerts..." />
          ) : alertsError ? (
            <ErrorState
              title="Failed to load alerts"
              message="Could not retrieve active alerts from the FastAPI backend."
              onRetry={() => refetchAlerts()}
            />
          ) : filteredAlerts.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No active alerts"
              description={
                hasFilters
                  ? 'No alerts match your current filter criteria.'
                  : 'All monitored campus devices are operating normally with no active alerts.'
              }
              className="py-8"
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <EventTable rows={filteredAlerts} onSelect={setSelectedEvent} />
          )}
        </TabsContent>

        <TabsContent value="events" className="mt-4">
          {eventsLoading ? (
            <LoadingState label="Loading event timeline..." />
          ) : eventsError ? (
            <ErrorState
              title="Failed to load event timeline"
              message="Could not retrieve event history from the FastAPI backend."
              onRetry={() => refetchEvents()}
            />
          ) : filteredEvents.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No security events recorded"
              description={
                hasFilters
                  ? 'No events match your current filter criteria.'
                  : 'No historical events have been recorded yet in this Digital Twin session.'
              }
              className="py-8"
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <EventTable rows={filteredEvents} onSelect={setSelectedEvent} />
          )}
        </TabsContent>
      </Tabs>

      {/* Pagination */}
      {currentTotal > pageSize && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-panel px-4 py-2.5 text-xs text-text-secondary">
          <span className="tabular-nums">
            Page {page} of {currentTotalPages} ({currentTotal} total)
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
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(currentTotalPages, p + 1))}
              disabled={page >= currentTotalPages}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Event Details Modal */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="rounded-lg border-border bg-panel sm:max-w-lg">
          {selectedEvent && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <SeverityBadge severity={selectedEvent.severity} />
                  <span className="font-mono text-xs text-text-muted">
                    {formatTimestamp(selectedEvent.timestamp)}
                  </span>
                </div>
                <DialogTitle className="pt-2 text-base font-semibold text-text-primary">
                  {selectedEvent.device_name} ({selectedEvent.device_id})
                </DialogTitle>
                <DialogDescription className="text-xs text-text-secondary">
                  {selectedEvent.location} · {selectedEvent.event_type.replace(/_/g, ' ')}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 pt-2 text-xs">
                <div className="rounded-md border border-border bg-panel-secondary/50 p-3">
                  <p className="text-text-muted mb-1 font-medium uppercase tracking-wider text-[11px]">
                    Description
                  </p>
                  <p className="text-text-primary leading-relaxed">{selectedEvent.message}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                    <p className="text-text-muted text-[11px]">Risk Score</p>
                    <p className="mt-0.5 font-mono font-semibold text-text-primary">
                      {selectedEvent.risk_score !== undefined
                        ? selectedEvent.risk_score.toFixed(4)
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                    <p className="text-text-muted text-[11px]">ML Prediction</p>
                    <p className="mt-0.5 font-mono font-semibold text-text-primary">
                      {selectedEvent.prediction || '—'}
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                    <p className="text-text-muted text-[11px]">Source IP</p>
                    <p className="mt-0.5 font-mono text-text-primary">
                      {selectedEvent.source_ip || '—'}
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-panel-secondary/50 p-2.5">
                    <p className="text-text-muted text-[11px]">State Transition</p>
                    <p className="mt-0.5 font-mono text-text-primary">
                      {selectedEvent.previous_status && selectedEvent.new_status
                        ? `${selectedEvent.previous_status} → ${selectedEvent.new_status}`
                        : selectedEvent.new_status || '—'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedEvent(null)}>
                  <X className="h-3.5 w-3.5" />
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EventTable({
  rows,
  onSelect,
}: {
  rows: Event[];
  onSelect: (ev: Event) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-panel-secondary/60 hover:bg-panel-secondary/60">
              <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Severity</TableHead>
              <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Event Type</TableHead>
              <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Description</TableHead>
              <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Source Device</TableHead>
              <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Timestamp</TableHead>
              <TableHead className="h-9 px-3 text-[11px] uppercase tracking-wider">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((ev, idx) => (
              <TableRow
                key={`${ev.timestamp}-${ev.device_id}-${idx}`}
                onClick={() => onSelect(ev)}
                className="cursor-pointer"
              >
                <TableCell className="px-3 py-2.5 whitespace-nowrap">
                  <SeverityBadge severity={ev.severity} />
                </TableCell>
                <TableCell className="px-3 py-2.5 whitespace-nowrap">
                  <span className="rounded border border-border bg-panel-secondary px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-text-secondary">
                    {ev.event_type.replace(/_/g, ' ')}
                  </span>
                </TableCell>
                <TableCell className="px-3 py-2.5 text-[13px] text-text-primary max-w-md truncate">
                  {ev.message}
                </TableCell>
                <TableCell className="px-3 py-2.5 whitespace-nowrap">
                  <div className="text-[13px] font-medium text-text-primary">{ev.device_name}</div>
                  <div className="font-mono text-[11px] text-primary-blue">{ev.device_id}</div>
                </TableCell>
                <TableCell
                  className="px-3 py-2.5 whitespace-nowrap text-xs text-text-secondary tabular-nums"
                  title={formatTimestamp(ev.timestamp)}
                >
                  <div>{formatRelativeTime(ev.timestamp)}</div>
                  <div className="text-[10px] text-text-muted">{formatTimestamp(ev.timestamp)}</div>
                </TableCell>
                <TableCell className="px-3 py-2.5 whitespace-nowrap">
                  {ev.new_status ? (
                    <StatusBadge kind="security" value={ev.new_status} />
                  ) : (
                    <span className="font-mono text-xs text-text-secondary">
                      {ev.risk_score !== undefined ? `Risk ${ev.risk_score.toFixed(3)}` : 'Recorded'}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
