import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export type RefreshIntervalMs = 10000 | 30000 | 60000 | 0;

interface AppSettingsContextValue {
  refreshInterval: RefreshIntervalMs;
  setRefreshInterval: (ms: RefreshIntervalMs) => void;
}

const STORAGE_KEY = 'campus_sentinel_refresh_interval';

function readStoredInterval(): RefreshIntervalMs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (parsed === 0 || parsed === 10000 || parsed === 30000 || parsed === 60000) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return 10000;
}

const AppSettingsContext = createContext<AppSettingsContextValue>({
  refreshInterval: 10000,
  setRefreshInterval: () => {},
});

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [refreshInterval, setRefreshIntervalState] = useState<RefreshIntervalMs>(readStoredInterval);

  const setRefreshInterval = useCallback((ms: RefreshIntervalMs) => {
    setRefreshIntervalState(ms);
    try {
      localStorage.setItem(STORAGE_KEY, String(ms));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <AppSettingsContext.Provider value={{ refreshInterval, setRefreshInterval }}>
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  return useContext(AppSettingsContext);
}

