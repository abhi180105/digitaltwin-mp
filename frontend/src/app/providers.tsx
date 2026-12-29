import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { TooltipProvider } from '../components/shared';
import { ToastProvider } from '../components/shared/Toast';
import { AppSettingsProvider } from './settings';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <AppSettingsProvider>
        <ToastProvider>
          <TooltipProvider delayDuration={200}>
            {children}
          </TooltipProvider>
        </ToastProvider>
      </AppSettingsProvider>
    </QueryClientProvider>
  );
}
