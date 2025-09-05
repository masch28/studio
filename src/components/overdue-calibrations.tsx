
"use client";

import Link from 'next/link';
import { format, differenceInDays } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import type { Gauge } from '@/lib/types';

export function OverdueCalibrations({ gauges }: { gauges: Gauge[] }) {
  const overdueGauges = gauges
    .filter((g) => g.status === 'Overdue')
    .sort((a, b) => new Date(a.nextCalibrationDate).getTime() - new Date(b.nextCalibrationDate).getTime());

  return (
    <Card className="lg:col-span-1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Overdue Calibrations
        </CardTitle>
        <CardDescription>Gauges that are past their calibration due date.</CardDescription>
      </CardHeader>
      <CardContent>
        {overdueGauges.length > 0 ? (
          <ul className="space-y-4">
            {overdueGauges.map((gauge) => {
              const daysOverdue = Math.abs(differenceInDays(new Date(gauge.nextCalibrationDate), new Date()));
              return (
                <li key={gauge.id}>
                    <Link href={`/dashboard/gauges/${gauge.id}`} className="block p-3 -m-3 rounded-lg hover:bg-destructive/10 transition-colors">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium">{gauge.name}</p>
                                <p className="text-sm text-muted-foreground">{gauge.location}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-medium">{format(new Date(gauge.nextCalibrationDate), 'MMM d')}</p>
                                <p className="text-xs text-destructive">{daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue</p>
                            </div>
                        </div>
                    </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center h-40 text-center">
            <p className="text-muted-foreground">No gauges are currently overdue.</p>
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
