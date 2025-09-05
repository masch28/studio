"use client"

import * as React from "react"
import { Pie, PieChart, ResponsiveContainer, Cell } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import type { Gauge } from "@/lib/types"

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(220, 70%, 70%)",
  "hsl(300, 70%, 70%)",
]

export function GaugeLocationChart({ gauges }: { gauges: Gauge[] }) {
  const locationCounts = React.useMemo(() => {
    const counts: { [key: string]: number } = {};
    gauges.forEach(gauge => {
        counts[gauge.location] = (counts[gauge.location] || 0) + 1;
    });
    return Object.entries(counts).map(([location, count]) => ({
        location,
        count
    })).filter(item => item.count > 0);
  }, [gauges]);


  const chartConfig = locationCounts.reduce((acc, item, index) => {
    acc[item.location] = {
      label: item.location,
      color: COLORS[index % COLORS.length],
    }
    return acc
  }, {} as any)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gauges by Location</CardTitle>
        <CardDescription>Distribution of gauges across different locations.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[300px]"
        >
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Pie
                data={locationCounts}
                dataKey="count"
                nameKey="location"
                innerRadius={60}
                strokeWidth={5}
                label
              >
                 {locationCounts.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <ChartLegend
                content={<ChartLegendContent nameKey="location" />}
                className="-translate-y-[2rem] flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
