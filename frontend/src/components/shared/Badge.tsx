import * as React from 'react';
import { cn } from '../../utils/cn';
import { getSecurityStateColor, getSecurityStateBgColor, getOperationalStatusColor, getOperationalStatusBgColor, getSeverityColor, getSeverityBgColor, getRiskColor, getRiskBgColor } from '../../utils/format';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  type?: 'security' | 'operational' | 'severity' | 'risk';
  value?: string | number;
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', type = 'default', value, children, ...props }, ref) => {
    let colorClass = '';
    let bgClass = '';
    if (type === 'security' && typeof value === 'string') {
      colorClass = getSecurityStateColor(value);
      bgClass = getSecurityStateBgColor(value);
    } else if (type === 'operational' && typeof value === 'string') {
      colorClass = getOperationalStatusColor(value);
      bgClass = getOperationalStatusBgColor(value);
    } else if (type === 'severity' && typeof value === 'string') {
      colorClass = getSeverityColor(value);
      bgClass = getSeverityBgColor(value);
    } else if (type === 'risk' && typeof value === 'number') {
      colorClass = getRiskColor(value);
      bgClass = getRiskBgColor(value);
    } else {
      colorClass = variant === 'destructive' ? 'text-critical-red' : 'text-text-primary';
      bgClass = variant === 'destructive' ? 'bg-critical-red/20 border-critical-red/50' : variant === 'outline' ? 'border-border' : 'bg-panel-elevated';
    }
    return (
      <span ref={ref} className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors', 'focus:outline-none focus:ring-2 focus:ring-primary-blue focus:ring-offset-2', colorClass, bgClass, className)} {...props}>
        {children}
      </span>
    );
  }
);
Badge.displayName = 'Badge';
export { Badge };
