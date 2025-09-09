
"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, LabelList } from "recharts"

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
import { useI18n } from "@/hooks/use-i18n"

export function GaugeStatusChart({ gauges }: { gauges: Gauge[] }) {
  const { i18n } = useI18n();
  const okGauges = gauges.filter((g) => g.status === "OK").length;
  const dueSoonGauges = gauges.filter((g) => g.status === "Due Soon").length;
  const overdueGauges = gauges.filter((g) => g.status === "Overdue").length;
  const blockedGauges = gauges.filter((g) => g.status === "Blocked").length;

  const chartData = [
    { status: i18n['OK'], count: okGauges, fill: "var(--color-ok)" },
    { status: i18n['Due Soon'], count: dueSoonGauges, fill: "var(--color-due-soon)" },
    { status: i18n['Overdue'], count: overdueGauges, fill: "var(--color-overdue)" },
     { status: i18n['Blocked'], count: blockedGauges, fill: "var(--color-blocked)" },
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
    blocked: {
      label: "Blocked",
      color: "hsl(var(--muted-foreground))",
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>{i18n.calibrationStatus}</CardTitle>
                <CardDescription>{i18n.distributionByStatus}</CardDescription>
            </div>
            <div className="text-right">
                <p className="text-sm text-muted-foreground">{i18n.totalGauges}</p>
                <p className="text-2xl font-bold">{gauges.length}</p>
            </div>
        </div>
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
                    <Bar dataKey="count" radius={4}>
                      <LabelList dataKey="count" position="top" fill="hsl(var(--primary-foreground))" />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
