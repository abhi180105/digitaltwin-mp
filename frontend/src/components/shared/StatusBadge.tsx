import { cn } from '../../utils/cn';

interface StatusBadgeProps {
  kind: 'operational' | 'security';
  value: string;
  className?: string;
}

const OPERATIONAL_STYLES: Record<string, string> = {
  ONLINE: 'bg-success-green/15 text-success-green border-success-green/30',
  OFFLINE: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  MAINTENANCE: 'bg-warning-amber/15 text-warning-amber border-warning-amber/30',
};

const SECURITY_STYLES: Record<string, string> = {
  NORMAL: 'bg-success-green/15 text-success-green border-success-green/30',
  WARNING: 'bg-warning-amber/15 text-warning-amber border-warning-amber/30',
  SUSPICIOUS: 'bg-orange/15 text-orange border-orange/30',
  UNDER_ATTACK: 'bg-critical-red/15 text-critical-red border-critical-red/35',
  COMPROMISED: 'bg-red-950/80 text-red-300 border-red-700/60',
  OFFLINE: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export function StatusBadge({ kind, value, className }: StatusBadgeProps) {
  const styles = kind === 'operational' ? OPERATIONAL_STYLES : SECURITY_STYLES;
  const colorClass = styles[value] || 'bg-panel-elevated text-text-secondary border-border-subtle';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase whitespace-nowrap',
        colorClass,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-85" aria-hidden="true" />
      {value.replace(/_/g, ' ')}
    </span>
  );
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-critical-red/15 text-critical-red border-critical-red/35',
  high: 'bg-orange/15 text-orange border-orange/35',
  warning: 'bg-warning-amber/15 text-warning-amber border-warning-amber/35',
  medium: 'bg-warning-amber/15 text-warning-amber border-warning-amber/35',
  info: 'bg-primary-blue/15 text-cyan border-primary-blue/30',
  low: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export function SeverityBadge({ severity, className }: { severity: string; className?: string }) {
  const normalized = severity.toLowerCase();
  const colorClass = SEVERITY_STYLES[normalized] || 'bg-panel-elevated text-text-secondary border-border-subtle';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap',
        colorClass,
        className
      )}
    >
      {severity}
    </span>
  );
}

