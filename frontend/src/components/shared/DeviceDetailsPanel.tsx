import { X, Cpu, Network, ShieldAlert, Clock } from 'lucide-react';
import type { Device } from '../../types/api';
import { StatusBadge, SeverityBadge } from './StatusBadge';
import { formatRiskScore, formatTimestamp, getRiskColor } from '../../utils/format';
import { Button } from './Button';

interface DeviceDetailsPanelProps {
  device: Device | null;
  onClose: () => void;
}

function DetailRow({ label, value, mono = false }: { label: string; value: string | undefined | null; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 border-b border-border/60 last:border-b-0">
      <span className="text-xs text-text-secondary shrink-0">{label}</span>
      <span className={`text-xs text-text-primary text-right truncate ${mono ? 'font-mono' : 'font-medium'}`}>
        {value || '—'}
      </span>
    </div>
  );
}

export function DeviceDetailsPanel({ device, onClose }: DeviceDetailsPanelProps) {
  if (!device) return null;

  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-panel shadow-sm overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-border bg-panel-elevated/50 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-primary-blue font-semibold">{device.device_id}</span>
            <span className="text-xs text-text-secondary">•</span>
            <span className="text-xs text-text-secondary truncate">{device.category || device.device_type}</span>
          </div>
          <h3 className="mt-0.5 text-sm font-semibold text-text-primary truncate">{device.name}</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close device details" className="h-7 w-7 shrink-0">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 scrollbar-thin">
        {/* Separated Operational & Security States */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-border bg-background/60 p-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Operational
            </p>
            <StatusBadge kind="operational" value={device.operational_status} />
          </div>
          <div className="rounded-lg border border-border bg-background/60 p-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-secondary mb-1.5">
              Security State
            </p>
            <StatusBadge kind="security" value={device.security_state} />
          </div>
        </div>

        {/* Risk Score */}
        <div className="rounded-lg border border-border bg-background/60 p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 text-text-secondary font-medium">
              <ShieldAlert className="h-3.5 w-3.5" />
              Risk Score
            </span>
            <span className={`font-mono font-semibold tabular-nums ${getRiskColor(device.risk_score)}`}>
              {formatRiskScore(device.risk_score)}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-panel-elevated overflow-hidden">
            <div
              className="h-full rounded-full bg-primary-blue transition-all"
              style={{
                width: `${Math.min(100, Math.max(2, device.risk_score * 100))}%`,
                backgroundColor:
                  device.risk_score >= 0.8
                    ? '#EF4444'
                    : device.risk_score >= 0.6
                    ? '#F97316'
                    : device.risk_score >= 0.3
                    ? '#F59E0B'
                    : '#22C55E',
              }}
            />
          </div>
        </div>

        {/* Network Identity */}
        <div>
          <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            <Network className="h-3.5 w-3.5" />
            Network & Location
          </h4>
          <div className="rounded-lg border border-border bg-background/40 px-3 py-1">
            <DetailRow label="Zone" value={device.zone || device.location} />
            <DetailRow label="Department" value={device.department} />
            <DetailRow label="IP Address" value={device.ip_address} mono />
            <DetailRow label="Subnet" value={device.subnet} mono />
            <DetailRow label="MAC Address" value={device.mac_address} mono />
            <DetailRow label="VLAN" value={device.vlan} mono />
          </div>
        </div>

        {/* System Info */}
        <div>
          <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            <Cpu className="h-3.5 w-3.5" />
            System & Firmware
          </h4>
          <div className="rounded-lg border border-border bg-background/40 px-3 py-1">
            <DetailRow label="Device Type" value={device.device_type} />
            <DetailRow label="OS" value={device.operating_system} />
            <DetailRow label="Firmware" value={device.firmware_version} mono />
            <DetailRow
              label="Last Seen"
              value={device.last_seen ? formatTimestamp(device.last_seen) : 'Never'}
            />
          </div>
        </div>

        {/* Connected Neighbors */}
        {device.connected_devices && device.connected_devices.length > 0 && (
          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Connected Nodes ({device.connected_devices.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {device.connected_devices.map((id) => (
                <span
                  key={id}
                  className="rounded-md border border-border-subtle bg-panel-elevated px-2 py-0.5 font-mono text-[11px] text-text-primary"
                >
                  {id}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Recent Events */}
        {device.recent_events && device.recent_events.length > 0 && (
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
              <Clock className="h-3.5 w-3.5" />
              Recent Events ({device.recent_events.length})
            </h4>
            <div className="space-y-2">
              {device.recent_events.slice(0, 5).map((ev, idx) => (
                <div key={`${ev.timestamp}-${idx}`} className="rounded-lg border border-border bg-background/50 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <SeverityBadge severity={ev.severity} />
                    <span className="text-[11px] text-text-secondary tabular-nums">
                      {formatTimestamp(ev.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-text-primary">{ev.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

