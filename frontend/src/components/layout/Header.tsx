import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Menu, PanelLeftClose, PanelLeftOpen, RefreshCw, Activity } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useOverview, useHealth } from '../../hooks';
import { Button } from '../shared';
import { NAV_GROUPS } from './nav';

interface HeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileNav: () => void;
}

export function Header({
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileNav,
}: HeaderProps) {
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: overview, dataUpdatedAt, isFetching: overviewFetching } = useOverview();
  const { data: health, isError: healthError } = useHealth();

  const path = location.pathname === '/' ? '/overview' : location.pathname;
  let section = 'MONITORING';
  let pageName = 'Overview';
  for (const group of NAV_GROUPS) {
    const match = group.items.find((item) => item.href === path);
    if (match) {
      section = group.label;
      pageName = match.name;
      break;
    }
  }

  const backendHealthy = !healthError && health?.status === 'healthy';
  const lastUpdatedText = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

  const handleGlobalRefresh = () => {
    queryClient.invalidateQueries();
  };

  return (
    <header className="sticky top-0 z-30 h-14 shrink-0 border-b border-border bg-topbar px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile drawer button */}
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="md:hidden rounded-md p-1.5 text-text-secondary hover:bg-panel-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Desktop sidebar collapse toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden md:inline-flex rounded-md p-1.5 text-text-secondary hover:bg-panel-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
          <span className="hidden sm:inline text-text-muted font-medium">Campus Sentinel</span>
          <span className="hidden sm:inline text-text-muted">/</span>
          <span className="hidden md:inline uppercase tracking-wider text-[11px] font-semibold text-text-muted">
            {section}
          </span>
          <span className="hidden md:inline text-text-muted">/</span>
          <span className="font-medium text-text-primary truncate">{pageName}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Digital Twin Status */}
        {overview && (
          <div className="hidden xl:flex items-center gap-3 rounded-md border border-border bg-panel px-2.5 py-1 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1.5 text-text-primary font-medium">
              <Activity className="h-3.5 w-3.5 text-primary-blue" />
              Twin Active
            </span>
            <span className="h-3 w-px bg-border" />
            <span>
              Devices <strong className="text-text-primary tabular-nums">{overview.stats.total_devices}</strong>
            </span>
            <span className="h-3 w-px bg-border" />
            <span>
              Online <strong className="text-success-green tabular-nums">{overview.stats.online_devices}</strong>
            </span>
            <span className="h-3 w-px bg-border" />
            <span>
              Alerts{' '}
              <strong
                className={cn(
                  'tabular-nums',
                  overview.stats.critical_alerts > 0 ? 'text-critical-red' : 'text-text-primary'
                )}
              >
                {overview.stats.critical_alerts}
              </strong>
            </span>
          </div>
        )}

        {/* Last sync */}
        <span className="hidden lg:inline text-[11px] font-mono text-text-muted tabular-nums">
          Synced {lastUpdatedText}
        </span>

        {/* Backend status */}
        <div
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium',
            backendHealthy
              ? 'border-success-green/30 bg-success-green/10 text-success-green'
              : 'border-critical-red/30 bg-critical-red/10 text-critical-red'
          )}
          title={backendHealthy ? 'FastAPI backend connected' : 'FastAPI backend unreachable'}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              backendHealthy ? 'bg-success-green' : 'bg-critical-red'
            )}
          />
          <span className="hidden sm:inline">{backendHealthy ? 'Connected' : 'Offline'}</span>
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={handleGlobalRefresh}
          title="Refresh all data"
          aria-label="Refresh all data"
          className="h-8 w-8"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', overviewFetching && 'animate-spin')} />
        </Button>
      </div>
    </header>
  );
}
