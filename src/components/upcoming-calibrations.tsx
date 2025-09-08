
"use client";

import Link from 'next/link';
import { format, differenceInDays } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Clock } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useI18n } from '@/hooks/use-i18n';

export function UpcomingCalibrations({ gauges }: { gauges: Gauge[] }) {
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;
  const upcomingGauges = gauges
    .filter((g) => g.status === 'Due Soon')
    .sort((a, b) => new Date(a.nextCalibrationDate).getTime() - new Date(b.nextCalibrationDate).getTime());

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
            <Clock className="h-6 w-6 text-chart-4" />
            <div>
                <CardTitle>{upcomingGauges.length} {i18n.upcoming}</CardTitle>
                <CardDescription>{i18n.gaugesDueIn30Days}</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        {upcomingGauges.length > 0 ? (
            <ScrollArea className="h-64">
                <ul className="space-y-4 pr-4">
                    {upcomingGauges.map((gauge) => {
                    const daysLeft = differenceInDays(new Date(gauge.nextCalibrationDate), new Date());
                    return (
                        <li key={gauge.id}>
                            <Link href={`/dashboard/gauges/${gauge.id}`} className="block p-3 -m-3 rounded-lg hover:bg-accent/50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium">{gauge.name}</p>
                                        <p className="text-sm text-muted-foreground">{gauge.location}</p>
                                    </div>
                                    <div className="text-right flex-shrink-0 ml-4">
                                        <p className="text-sm font-medium">{format(new Date(gauge.nextCalibrationDate), 'PPP', { locale })}</p>
                                        <p className="text-xs text-chart-4">{daysLeft} {daysLeft !== 1 ? i18n.daysLeft : i18n.dayLeft}</p>
                                    </div>
                                </div>
                            </Link>
                        </li>
                    );
                    })}
                </ul>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground">{i18n.noGaugesDueSoon}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
