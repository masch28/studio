"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartTooltip,
  ChartTooltipContent,
  ChartContainer,
} from "@/components/ui/chart"
import type { Gauge } from "@/lib/types"

export function GaugeStatusChart({ gauges }: { gauges: Gauge[] }) {
  const chartData = [
    { status: "OK", count: gauges.filter((g) => g.status === "OK").length, fill: "var(--color-ok)" },
    { status: "Due Soon", count: gauges.filter((g) => g.status === "Due Soon").length, fill: "var(--color-due-soon)" },
    { status: "Overdue", count: gauges.filter((g) => g.status === "Overdue").length, fill: "var(--color-overdue)" },
  ]

  const chartConfig = {
    count: {
      label: "Count",
    },
    ok: {
      label: "OK",
      color: "hsl(var(--chart-2))",
    },
    "due-soon": {
      label: "Due Soon",
      color: "hsl(var(--chart-4))",
    },
    overdue: {
      label: "Overdue",
      color: "hsl(var(--destructive))",
    },
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Calibration Status</CardTitle>
        <CardDescription>Distribution of gauges by their calibration status.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                    dataKey="status"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
                    />
                    <YAxis allowDecimals={false} />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" />}
                    />
                    <Bar dataKey="count" radius={4} />
                </BarChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
