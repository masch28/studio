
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
import type { Gauge, GaugeTypeObject } from "@/lib/types"
import { useI18n } from "@/hooks/use-i18n"
import { getAllGaugeTypes } from "@/lib/actions"

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(220, 70%, 70%)",
  "hsl(300, 70%, 70%)",
]

export function GaugeTypeChart({ gauges }: { gauges: Gauge[] }) {
  const { i18n } = useI18n();
  const [gaugeTypes, setGaugeTypes] = React.useState<GaugeTypeObject[]>([]);

  React.useEffect(() => {
    async function fetchTypes() {
      const typesData = await getAllGaugeTypes();
      setGaugeTypes(typesData);
    }
    fetchTypes();
  }, []);

  const typeCounts = gaugeTypes.map((typeObj) => {
    const type = typeObj.name;
    return {
      type: i18n[(type.replace(/\s+/g, '') as string).toLowerCase() as keyof typeof i18n] || type,
      count: gauges.filter((g) => g.type === type).length,
    }
  }).filter(item => item.count > 0);

  const chartConfig = typeCounts.reduce((acc, item, index) => {
    acc[item.type] = {
      label: item.type,
      color: COLORS[index % COLORS.length],
    }
    return acc
  }, {} as any)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{i18n.gaugeTypes}</CardTitle>
        <CardDescription>{i18n.distributionByGaugeType}</CardDescription>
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
                data={typeCounts}
                dataKey="count"
                nameKey="type"
                innerRadius={60}
                strokeWidth={5}
              >
                 {typeCounts.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <ChartLegend
                content={<ChartLegendContent nameKey="type" />}
                className="-translate-y-[2rem] flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
