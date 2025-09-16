
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from './ui/chart';
import { useI18n } from '@/hooks/use-i18n';

interface KpiCardProps {
  title: string;
  value: number;
  description: string;
  helpText: string;
  breakdown?: {
    name: string;
    value: number;
    fill: string;
  }[];
}

export function KpiCard({ title, value, description, helpText, breakdown }: KpiCardProps) {
  const { i18n } = useI18n();

    const getProgressColor = (val: number) => {
        if (val < 50) return 'bg-destructive';
        if (val < 80) return 'bg-yellow-500';
        return 'bg-chart-2';
    }
    
    const chartConfig = breakdown?.reduce((acc, item) => {
      acc[item.name] = { label: item.name, color: item.fill };
      return acc;
    }, {} as any);


  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className={cn("grid gap-4", breakdown && "md:grid-cols-2")}>
            <div>
                <div className="text-5xl font-bold tracking-tighter">{value.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground mt-1">{helpText}</p>
                <Progress value={value} indicatorClassName={getProgressColor(value)} className="w-full h-2 mt-4" />
            </div>
            {breakdown && breakdown.some(d => d.value > 0) && (
                <div className="flex flex-col items-center">
                    <span className="text-xs font-semibold text-muted-foreground mb-1">Breakdown of Unavailability</span>
                     <ChartContainer config={chartConfig} className="min-h-[100px] w-full max-w-[150px]">
                        <ResponsiveContainer width="100%" height={100}>
                            <PieChart>
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent indicator="dot" hideLabel nameKey="name" />}
                                />
                                <Pie
                                    data={breakdown}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={30}
                                    outerRadius={45}
                                    strokeWidth={1}
                                >
                                    {breakdown.map((entry) => (
                                        <Cell key={entry.name} fill={entry.fill} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartContainer>
                </div>
            )}
        </div>
      </CardContent>
    </Card>
  );
}
