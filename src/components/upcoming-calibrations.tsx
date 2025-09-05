
"use client";

import Link from 'next/link';
import { format, differenceInDays } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Clock } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';

export function UpcomingCalibrations({ gauges }: { gauges: Gauge[] }) {
  const upcomingGauges = gauges
    .filter((g) => g.status === 'Due Soon')
    .sort((a, b) => new Date(a.nextCalibrationDate).getTime() - new Date(b.nextCalibrationDate).getTime());

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
            <Clock className="h-6 w-6 text-chart-4" />
            <div>
                <CardTitle>{upcomingGauges.length} Upcoming</CardTitle>
                <CardDescription>Gauges due for calibration in the next 30 days.</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        {upcomingGauges.length > 0 ? (
            <ScrollArea className="h-72">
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
                                        <p className="text-sm font-medium">{format(new Date(gauge.nextCalibrationDate), "'CW' II, yyyy")}</p>
                                        <p className="text-xs text-chart-4">{daysLeft} day{daysLeft !== 1 ? 's' : ''} left</p>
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
            <p className="text-muted-foreground">No gauges are due for calibration soon.</p>
             <Button variant="link" asChild>
                <Link href="/dashboard">
                    View All Gauges
                    <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
