import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Shield, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Tooltip, TooltipContent, TooltipTrigger } from '../shared';
import { NAV_GROUPS } from './nav';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const location = useLocation();

  useEffect(() => {
    onCloseMobile();
  }, [location.pathname, onCloseMobile]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onCloseMobile]);

  const renderNav = (isCollapsed: boolean, isMobile: boolean) => (
    <div className="flex h-full w-full flex-col bg-sidebar border-r border-border select-none">
      {/* Brand Header */}
      <div
        className={cn(
          'flex items-center border-b border-border h-14 shrink-0 px-3',
          isCollapsed ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-blue/15 border border-primary-blue/35 text-primary-blue">
            <Shield className="h-4 w-4" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-[13px] font-semibold tracking-tight text-text-primary truncate leading-tight">
                Campus Sentinel
              </p>
              <p className="text-[10.5px] text-text-muted leading-tight mt-0.5 whitespace-nowrap">
                Digital Twin Security Platform
              </p>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-text-secondary hover:bg-panel-elevated hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5 scrollbar-thin"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isRootOverview = item.href === '/overview' && location.pathname === '/';
                const link = (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={({ isActive }) => {
                      const active = isActive || isRootOverview;
                      return cn(
                        'relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue',
                        isCollapsed && 'justify-center px-0',
                        active
                          ? 'bg-panel-secondary text-text-primary border border-border'
                          : 'text-text-secondary border border-transparent hover:bg-panel/70 hover:text-text-primary'
                      );
                    }}
                  >
                    {({ isActive }) => {
                      const active = isActive || isRootOverview;
                      return (
                        <>
                          {active && !isCollapsed && (
                            <span
                              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-primary-blue"
                              aria-hidden="true"
                            />
                          )}
                          <item.icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              active ? 'text-primary-blue' : 'text-text-secondary'
                            )}
                          />
                          {!isCollapsed && <span className="truncate">{item.name}</span>}
                        </>
                      );
                    }}
                  </NavLink>
                );

                if (isCollapsed) {
                  return (
                    <Tooltip key={item.name}>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent
                        side="right"
                        className="bg-panel-elevated border-border text-text-primary text-xs"
                      >
                        {item.name}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return link;
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer status */}
      {!isCollapsed && (
        <div className="border-t border-border px-3.5 py-2.5 text-[11px] text-text-muted flex items-center justify-between">
          <span>SOC Workspace</span>
          <span className="font-mono">v1.0</span>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 h-screen sticky top-0 z-20 transition-[width] duration-200 ease-out',
          collapsed ? 'w-[68px]' : 'w-60'
        )}
      >
        {renderNav(collapsed, false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-60 z-50">
            {renderNav(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
