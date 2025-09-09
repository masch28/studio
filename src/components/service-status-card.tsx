
"use client";

import Link from 'next/link';
import { format, differenceInDays, isToday } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wrench, AlertTriangle } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useI18n } from '@/hooks/use-i18n';
import { cn } from '@/lib/utils';

export function ServiceStatusCard({ gauges }: { gauges: Gauge[] }) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  
  const sortedGauges = gauges.sort((a, b) => {
      const dateA = a.expectedReturnDate ? new Date(a.expectedReturnDate).getTime() : Infinity;
      const dateB = b.expectedReturnDate ? new Date(b.expectedReturnDate).getTime() : Infinity;
      return dateA - dateB;
  });

  return (
    <Card className="flex flex-col">
       <CardHeader>
        <div className="flex items-center gap-2">
            <Wrench className="h-6 w-6 text-blue-500" />
            <div>
                <CardTitle>{gauges.length} In Service</CardTitle>
                <CardDescription>Gauges currently out for external service.</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        {sortedGauges.length > 0 ? (
            <ScrollArea className="h-64">
                <ul className="space-y-4 pr-4">
                    {sortedGauges.map((gauge) => {
                        const isReturnOverdue = gauge.expectedReturnDate && new Date(gauge.expectedReturnDate) < new Date() && !isToday(new Date(gauge.expectedReturnDate));
                        const daysOverdue = gauge.expectedReturnDate ? differenceInDays(new Date(), new Date(gauge.expectedReturnDate)) : 0;
                        return (
                            <li key={gauge.id}>
                                <Link href={`/dashboard/gauges/${gauge.id}`} className={cn(
                                    "block p-3 -m-3 rounded-lg transition-colors",
                                    isReturnOverdue ? "hover:bg-amber-500/10" : "hover:bg-accent/50"
                                )}>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">{gauge.name}</p>
                                            <p className="text-sm text-muted-foreground">{gauge.serviceProvider?.name ?? 'N/A'}</p>
                                        </div>
                                        {gauge.expectedReturnDate && (
                                            <div className="text-right flex-shrink-0 ml-4">
                                                <p className="text-sm font-medium">{format(new Date(gauge.expectedReturnDate), 'PPP', { locale })}</p>
                                                {isReturnOverdue ? (
                                                     <p className="text-xs text-amber-600 flex items-center justify-end gap-1">
                                                        <AlertTriangle className="h-3 w-3" />
                                                        {daysOverdue} {daysOverdue !== 1 ? 'days overdue' : 'day overdue'}
                                                    </p>
                                                ) : (
                                                     <p className="text-xs text-muted-foreground">Return Expected</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground">No gauges are currently out for service.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
