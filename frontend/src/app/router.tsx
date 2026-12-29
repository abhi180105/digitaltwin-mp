import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from '../components/layout';
import { Overview } from '../pages/Overview';
import { NetworkTopology } from '../pages/NetworkTopology';
import { DeviceInventory } from '../pages/DeviceInventory';
import { ThreatMonitoring } from '../pages/ThreatMonitoring';
import { SimulationLab } from '../pages/SimulationLab';
import { MLAnalytics } from '../pages/MLAnalytics';
import { Reports } from '../pages/Reports';
import { Settings } from '../pages/Settings';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'overview', element: <Overview /> },
      { path: 'topology', element: <NetworkTopology /> },
      { path: 'devices', element: <DeviceInventory /> },
      { path: 'threats', element: <ThreatMonitoring /> },
      { path: 'simulations', element: <SimulationLab /> },
      { path: 'analytics', element: <MLAnalytics /> },
      { path: 'reports', element: <Reports /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
]);
