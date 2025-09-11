
"use client"

import { Pie, PieChart, ResponsiveContainer, Cell } from "recharts"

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
import { cn } from "@/lib/utils"

export function GaugeStatusChart({ gauges }: { gauges: Gauge[] }) {
  const { i18n } = useI18n();
  const okGauges = gauges.filter((g) => g.status === "OK").length;
  const dueSoonGauges = gauges.filter((g) => g.status === "Due Soon").length;
  const overdueGauges = gauges.filter((g) => g.status === "Overdue").length;
  const blockedGauges = gauges.filter((g) => g.status === "Blocked").length;
  const inServiceGauges = gauges.filter((g) => g.status === "In Service").length;

  const chartData = [
    { status: i18n['ok'], count: okGauges, fill: "hsl(var(--chart-2))" },
    { status: i18n['duesoon'], count: dueSoonGauges, fill: "hsl(var(--chart-4))" },
    { status: i18n['overdue'], count: overdueGauges, fill: "hsl(var(--destructive))" },
    { status: i18n['blocked'], count: blockedGauges, fill: "hsl(var(--muted-foreground))" },
    { status: i18n['inservice'], count: inServiceGauges, fill: "hsl(210, 80%, 60%)" },
  ].filter(d => d.count > 0);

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
    },
    "in-service": {
        label: "In Service",
        color: "hsl(210, 80%, 60%)"
    }
  }

  const totalGauges = gauges.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{i18n.calibrationStatus}</CardTitle>
        <CardDescription>{i18n.distributionByStatus}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
                <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <ChartTooltip
                            cursor={false}
                            content={<ChartTooltipContent indicator="dot" hideLabel />}
                        />
                        <Pie
                            data={chartData}
                            dataKey="count"
                            nameKey="status"
                            innerRadius={80}
                            outerRadius={100}
                            strokeWidth={2}
                        >
                            {chartData.map((entry) => (
                                <Cell key={entry.status} fill={entry.fill} />
                            ))}
                        </Pie>
                         <text
                            x="50%"
                            y="50%"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="fill-foreground text-3xl font-bold"
                        >
                            {totalGauges}
                        </text>
                    </PieChart>
                </ResponsiveContainer>
            </ChartContainer>
            <div className="flex flex-col gap-4 text-sm">
                {chartData.map(item => (
                    <div key={item.status} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.fill }} />
                            <span>{item.status}</span>
                        </div>
                        <span className="font-semibold">{item.count}</span>
                    </div>
                ))}
            </div>
        </div>
      </CardContent>
    </Card>
  )
}
