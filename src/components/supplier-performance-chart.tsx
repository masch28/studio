
'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/hooks/use-i18n';
import type { SupplierEvaluation } from '@/lib/types';
import { format } from 'date-fns';
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';

interface SupplierPerformanceChartProps {
  evaluations: SupplierEvaluation[];
}

const chartConfig = {
  overallScore: {
    label: 'Gesamtpunktzahl',
    color: 'hsl(var(--foreground))',
  },
  quality: {
    label: 'Qualität',
    color: 'hsl(var(--chart-1))',
  },
  delivery: {
    label: 'Lieferzuverlässigkeit',
    color: 'hsl(var(--chart-2))',
  },
  price: {
    label: 'Preis',
    color: 'hsl(var(--chart-3))',
  },
  service: {
    label: 'Service',
    color: 'hsl(var(--chart-4))',
  },
  sustainability: {
    label: 'Nachhaltigkeit',
    color: 'hsl(var(--chart-5))',
  },
  foodSafety: {
    label: 'Lebensmittelsicherheit',
    color: 'hsl(210 80% 60%)',
  },
} satisfies ChartConfig;


export function SupplierPerformanceChart({ evaluations }: SupplierPerformanceChartProps) {
  const { i18n } = useI18n();
  const [activeChart, setActiveChart] = React.useState<keyof typeof chartConfig | 'all'>('all');

  if (!evaluations || evaluations.length === 0) {
    return null;
  }

  const latestEvaluation = evaluations[0];
  const radarChartData = Object.entries(latestEvaluation.scores)
    .map(([key, value]) => ({
      criterion: chartConfig[key as keyof typeof chartConfig]?.label || key,
      score: value,
    }))
    .filter(item => item.score !== null && item.score !== 'N/A');

  const lineChartData = evaluations
    .map(e => ({
      date: format(new Date(e.date), 'dd.MM.yy'),
      overallScore: e.overallScore,
      quality: e.scores.quality,
      delivery: e.scores.delivery,
      price: e.scores.price,
      service: e.scores.service,
      sustainability: e.scores.sustainability,
      foodSafety: e.scores.foodSafety,
    }))
    .reverse();
    
  const yAxisTicks = Array.from({ length: 21 }, (_, i) => i * 0.5);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance</CardTitle>
        <CardDescription>Grafische Auswertung der Lieferantenbewertungen.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="latest" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="latest">Letzte Bewertung</TabsTrigger>
            <TabsTrigger value="history" disabled={evaluations.length < 2}>Verlauf</TabsTrigger>
          </TabsList>
          <TabsContent value="latest">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square h-64">
              <RadarChart data={radarChartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent indicator="dot" />}
                />
                <PolarAngleAxis dataKey="criterion" />
                <PolarGrid />
                <PolarRadiusAxis angle={30} domain={[0, 10]} />
                <Radar
                  name={latestEvaluation.evaluator?.name || 'Evaluation'}
                  dataKey="score"
                  stroke="hsl(var(--chart-1))"
                  fill="hsl(var(--chart-1))"
                  fillOpacity={0.6}
                />
                 <PolarRadiusAxis angle={90} domain={[0, 10]} />
                 <Radar
                  name="Target"
                  dataKey="target"
                  stroke="hsl(var(--border))"
                  fill="none"
                  strokeDasharray="4 4"
                  data={radarChartData.map(d => ({ ...d, target: 7 }))}
                />
              </RadarChart>
            </ChartContainer>
          </TabsContent>
          <TabsContent value="history">
             <ChartContainer
                config={chartConfig}
                className="aspect-auto h-[300px] w-full"
                >
                <LineChart
                    data={lineChartData}
                    margin={{ top: 5, right: 10, left: -20, bottom: 20 }}
                >
                    <CartesianGrid vertical={false} />
                    <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    />
                    <YAxis
                      domain={[0, 10]}
                      ticks={yAxisTicks}
                      tickFormatter={(value) => value.toFixed(1)}
                    />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="line" />}
                    />
                    <ChartLegend
                        content={
                            <ChartLegendContent
                                onMouseOver={(chart) => setActiveChart(chart.dataKey as keyof typeof chartConfig)}
                                onMouseLeave={() => setActiveChart('all')}
                            />
                        }
                    />
                     {Object.keys(chartConfig).map((key) => {
                        const config = chartConfig[key as keyof typeof chartConfig];
                        return (
                            <Line
                                key={key}
                                dataKey={key}
                                type="monotone"
                                stroke={config.color}
                                strokeWidth={key === 'overallScore' ? 3 : 1.5}
                                dot={key === 'overallScore'}
                                hide={
                                    activeChart !== 'all' && activeChart !== key
                                }
                            />
                        );
                    })}
                </LineChart>
            </ChartContainer>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
