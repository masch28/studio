
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  value: number;
  description: string;
  helpText: string;
}

export function KpiCard({ title, value, description, helpText }: KpiCardProps) {
    const getProgressColor = (val: number) => {
        if (val < 50) return 'bg-destructive';
        if (val < 80) return 'bg-yellow-500';
        return 'bg-chart-2';
    }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-5xl font-bold tracking-tighter">{value.toFixed(1)}%</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
        <Progress value={value} indicatorClassName={getProgressColor(value)} className="w-full h-2 mt-4" />
        <p className="text-xs text-muted-foreground mt-2">{helpText}</p>
      </CardContent>
    </Card>
  );
}
