
'use client';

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
  Rectangle,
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
    color: 'hsl(var(--chart-1))',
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
    color: 'hsl(var(--chart-2))',
  },
} satisfies ChartConfig;


export function SupplierPerformanceChart({ evaluations }: SupplierPerformanceChartProps) {
  const { i18n } = useI18n();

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
              <RadarChart data={radarChartData}>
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
              </RadarChart>
            </ChartContainer>
          </TabsContent>
          <TabsContent value="history">
            <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
                <LineChart
                    data={lineChartData}
                    margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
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
                    <Line
                        dataKey="overallScore"
                        type="monotone"
                        stroke="hsl(var(--chart-1))"
                        strokeWidth={2}
                        dot={true}
                    />
                </LineChart>
            </ChartContainer>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
