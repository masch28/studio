
"use client";

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Ban } from 'lucide-react';
import type { Gauge } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useI18n } from '@/hooks/use-i18n';

export function BlockedGaugesCard({ gauges }: { gauges: Gauge[] }) {
  const { i18n } = useI18n();

  return (
    <Card className="flex flex-col">
       <CardHeader>
        <div className="flex items-center gap-2">
            <Ban className="h-6 w-6 text-slate-500" />
            <div>
                <CardTitle>{gauges.length} {i18n.blocked}</CardTitle>
                <CardDescription>{i18n.blockedGaugesCardDescription}</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        {gauges.length > 0 ? (
            <ScrollArea className="h-64">
                <ul className="space-y-4 pr-4">
                    {gauges.map((gauge) => (
                        <li key={gauge.id}>
                            <Link href={`/dashboard/gauges/${gauge.id}`} className="block p-3 -m-3 rounded-lg hover:bg-slate-500/10 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium">{gauge.name}</p>
                                        <p className="text-sm text-muted-foreground">{gauge.location}</p>
                                    </div>
                                    <div className="text-right flex-shrink-0 ml-4">
                                        <p className="text-xs text-muted-foreground">{gauge.blockReason || 'No reason given'}</p>
                                    </div>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground">{i18n.noGaugesBlocked}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
