
import { cn } from '@/lib/utils';
import type { GaugeStatus } from '@/lib/types';
import { de } from '@/lib/i18n';

export function GaugeStatusBadge({ status }: { status: GaugeStatus }) {
  const statusStyles: { [key in GaugeStatus]: { dot: string; text: string } } = {
    OK: { dot: 'bg-chart-2', text: 'text-chart-2' },
    'Due Soon': { dot: 'bg-chart-4', text: 'text-chart-4' },
    Overdue: { dot: 'bg-destructive', text: 'text-destructive' },
    Blocked: { dot: 'bg-slate-500', text: 'text-slate-500' },
  };

  return (
    <div className="flex items-center gap-2">
      <span className={cn('h-2 w-2 rounded-full', statusStyles[status].dot)} />
      <span className="text-sm capitalize">{de[status]}</span>
    </div>
  );
}
