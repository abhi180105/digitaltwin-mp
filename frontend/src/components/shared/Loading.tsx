import { cn } from '../../utils/cn';
interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> { size?: 'sm' | 'md' | 'lg'; }
export function Spinner({ className, size = 'md', ...props }: SpinnerProps) {
  const sizeClasses = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return <div className={cn('animate-spin rounded-full border-2 border-border border-t-primary-blue', sizeClasses[size], className)} {...props} />;
}
export function LoadingSkeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('animate-pulse rounded bg-panel-elevated', className)} {...props} />;
}
export function LoadingOverlay({ children, isLoading }: { children: React.ReactNode; isLoading: boolean }) {
  return (<div className="relative">{children}{isLoading && (<div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10"><Spinner size="lg" /></div>)}</div>);
}
