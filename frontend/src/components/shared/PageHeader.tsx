import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string | null;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  lastUpdated,
  onRefresh,
  isRefreshing = false,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[13px] text-text-secondary">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {lastUpdated && (
          <span className="text-[11px] font-mono text-text-muted tabular-nums mr-1">
            Updated {lastUpdated}
          </span>
        )}
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        )}
        {actions}
      </div>
    </div>
  );
}
