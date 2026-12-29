export function formatRiskScore(score: number): string {
  return score.toFixed(4);
}

export function getRiskColor(score: number): string {
  if (score >= 0.8) return 'text-critical-red';
  if (score >= 0.6) return 'text-orange';
  if (score >= 0.4) return 'text-warning-amber';
  if (score >= 0.2) return 'text-cyan';
  return 'text-success-green';
}

export function getRiskBgColor(score: number): string {
  if (score >= 0.8) return 'bg-critical-red/20 border-critical-red/50';
  if (score >= 0.6) return 'bg-orange/20 border-orange/50';
  if (score >= 0.4) return 'bg-warning-amber/20 border-warning-amber/50';
  if (score >= 0.2) return 'bg-cyan/20 border-cyan/50';
  return 'bg-success-green/20 border-success-green/50';
}

export function getSecurityStateColor(state: string): string {
  switch (state) {
    case 'NORMAL': return 'text-success-green';
    case 'WARNING': return 'text-warning-amber';
    case 'SUSPICIOUS': return 'text-orange';
    case 'UNDER_ATTACK': return 'text-critical-red';
    case 'COMPROMISED': return 'text-critical-red';
    case 'OFFLINE': return 'text-text-secondary';
    default: return 'text-text-secondary';
  }
}

export function getSecurityStateBgColor(state: string): string {
  switch (state) {
    case 'NORMAL': return 'bg-success-green/20 border-success-green/50';
    case 'WARNING': return 'bg-warning-amber/20 border-warning-amber/50';
    case 'SUSPICIOUS': return 'bg-orange/20 border-orange/50';
    case 'UNDER_ATTACK': return 'bg-critical-red/20 border-critical-red/50';
    case 'COMPROMISED': return 'bg-critical-red/20 border-critical-red/50';
    case 'OFFLINE': return 'bg-text-secondary/20 border-text-secondary/50';
    default: return 'bg-text-secondary/20 border-text-secondary/50';
  }
}

export function getOperationalStatusColor(status: string): string {
  switch (status) {
    case 'ONLINE': return 'text-success-green';
    case 'OFFLINE': return 'text-text-secondary';
    case 'MAINTENANCE': return 'text-warning-amber';
    default: return 'text-text-secondary';
  }
}

export function getOperationalStatusBgColor(status: string): string {
  switch (status) {
    case 'ONLINE': return 'bg-success-green/20 border-success-green/50';
    case 'OFFLINE': return 'bg-text-secondary/20 border-text-secondary/50';
    case 'MAINTENANCE': return 'bg-warning-amber/20 border-warning-amber/50';
    default: return 'bg-text-secondary/20 border-text-secondary/50';
  }
}

export function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

export function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return 'text-critical-red';
    case 'warning': return 'text-warning-amber';
    case 'info': return 'text-cyan';
    default: return 'text-text-secondary';
  }
}

export function getSeverityBgColor(severity: string): string {
  switch (severity) {
    case 'critical': return 'bg-critical-red/20 border-critical-red/50';
    case 'warning': return 'bg-warning-amber/20 border-warning-amber/50';
    case 'info': return 'bg-cyan/20 border-cyan/50';
    default: return 'bg-text-secondary/20 border-text-secondary/50';
  }
}
