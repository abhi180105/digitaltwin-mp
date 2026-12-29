import {
  LayoutDashboard,
  Network,
  Server,
  AlertTriangle,
  Zap,
  BarChart3,
  FileText,
  Settings,
} from 'lucide-react';

export interface NavItem {
  name: string;
  pageTitle: string;
  href: string;
  icon: typeof LayoutDashboard;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'MONITORING',
    items: [{ name: 'Overview', pageTitle: 'Security Overview', href: '/overview', icon: LayoutDashboard }],
  },
  {
    label: 'NETWORK',
    items: [
      { name: 'Network Topology', pageTitle: 'Network Topology', href: '/topology', icon: Network },
      { name: 'Device Inventory', pageTitle: 'Device Inventory', href: '/devices', icon: Server },
    ],
  },
  {
    label: 'SECURITY',
    items: [
      { name: 'Threat Monitoring', pageTitle: 'Threat Monitoring', href: '/threats', icon: AlertTriangle },
      { name: 'Simulation Lab', pageTitle: 'Simulation Lab', href: '/simulations', icon: Zap },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [
      { name: 'ML Analytics', pageTitle: 'ML Analytics', href: '/analytics', icon: BarChart3 },
      { name: 'Reports', pageTitle: 'Reports', href: '/reports', icon: FileText },
    ],
  },
  {
    label: 'SYSTEM',
    items: [{ name: 'Settings', pageTitle: 'Settings', href: '/settings', icon: Settings }],
  },
];

