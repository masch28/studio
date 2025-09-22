
'use client';

import type { ServiceHistoryEntry } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, Truck, Wrench } from 'lucide-react';
import { format } from 'date-fns';
import { useI18n } from '@/hooks/use-i18n';
import { de, enUS } from 'date-fns/locale';

interface ServiceHistoryCardProps {
  serviceHistory: ServiceHistoryEntry[];
}

export function ServiceHistoryCard({ serviceHistory }: ServiceHistoryCardProps) {
    const { i18n, language } = useI18n();
    const locale = language === 'de' ? de : enUS;

    const getIcon = (action: string) => {
        if (action.includes('Sent to service')) return <Wrench className="h-4 w-4" />;
        if (action.includes('Tracking number added')) return <Truck className="h-4 w-4" />;
        return <History className="h-4 w-4" />;
    }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Service-Verlauf</CardTitle>
        <CardDescription>Ein Protokoll aller servicebezogenen Aktivitäten für dieses Prüfmittel.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-64">
          <div className="space-y-6 pr-4">
            {serviceHistory.map((entry) => (
              <div key={entry.id} className="relative pl-8">
                <div className="absolute left-0 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                    {getIcon(entry.action)}
                </div>
                 <div className="font-semibold">{entry.action}</div>
                 <time className="block text-xs text-muted-foreground">
                    {format(new Date(entry.timestamp), 'dd. MMM yyyy, HH:mm')} von {entry.user}
                 </time>
                {entry.details && (
                    <p className="mt-1 text-sm text-muted-foreground">{entry.details}</p>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
