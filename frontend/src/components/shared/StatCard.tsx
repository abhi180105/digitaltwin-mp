import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

type StatTone = 'default' | 'primary' | 'success' | 'warning' | 'critical';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  className?: string;
}

const toneStyles: Record<StatTone, { accent: string; iconBg: string; iconText: string; valueText: string }> = {
  default: {
    accent: 'bg-text-muted/40',
    iconBg: 'bg-panel-secondary border-border',
    iconText: 'text-text-secondary',
    valueText: 'text-text-primary',
  },
  primary: {
    accent: 'bg-primary-blue',
    iconBg: 'bg-primary-blue/10 border-primary-blue/25',
    iconText: 'text-primary-blue',
    valueText: 'text-text-primary',
  },
  success: {
    accent: 'bg-success-green',
    iconBg: 'bg-success-green/10 border-success-green/25',
    iconText: 'text-success-green',
    valueText: 'text-success-green',
  },
  warning: {
    accent: 'bg-warning-amber',
    iconBg: 'bg-warning-amber/10 border-warning-amber/25',
    iconText: 'text-warning-amber',
    valueText: 'text-warning-amber',
  },
  critical: {
    accent: 'bg-critical-red',
    iconBg: 'bg-critical-red/10 border-critical-red/25',
    iconText: 'text-critical-red',
    valueText: 'text-critical-red',
  },
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'default',
  className,
}: StatCardProps) {
  const style = toneStyles[tone];

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border border-border bg-panel p-4 transition-colors duration-150 hover:bg-panel-secondary/50',
        className
      )}
    >
      <span className={cn('absolute inset-x-0 top-0 h-[2px]', style.accent)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary truncate">
            {label}
          </p>
          <p className={cn('mt-1.5 text-[28px] font-semibold leading-none tabular-nums tracking-tight', style.valueText)}>
            {value}
          </p>
          {subtext && (
            <p className="mt-2 text-[12px] text-text-muted truncate">{subtext}</p>
          )}
        </div>
        {Icon && (
          <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md border', style.iconBg)}>
            <Icon className={cn('h-4 w-4', style.iconText)} />
          </div>
        )}
      </div>
    </div>
  );
}
