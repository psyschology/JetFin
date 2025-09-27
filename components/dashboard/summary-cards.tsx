"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"

export function SummaryCards({
  totalIncome,
  totalExpenses,
  netBalance,
  cashInHand,
  trendPct,
  onEditCash,
}: {
  totalIncome: number
  totalExpenses: number
  netBalance: number
  cashInHand: number
  trendPct: number
  onEditCash?: () => void
}) {
  const items = [
    { label: "Total Income", value: totalIncome, hint: "All-time inflow" },
    { label: "Total Expenses", value: totalExpenses, hint: "All-time outflow" },
    { label: "Net Balance", value: netBalance, hint: `MTD vs last month: ${trendPct.toFixed(1)}%` },
  ]
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {items.map((i) => (
        <Card key={i.label} className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">{i.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">₹{i.value.toLocaleString("en-IN")}</div>
            <Separator className="my-2" />
            <p className="text-xs text-muted-foreground">{i.hint}</p>
          </CardContent>
        </Card>
      ))}
      <Card className="bg-card">
        <CardHeader className="pb-2 flex items-center justify-between">
          <CardTitle className="text-sm text-muted-foreground">Cash in Hand</CardTitle>
          {onEditCash && (
            <Button size="sm" variant="outline" onClick={onEditCash}>
              Edit
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold">₹{cashInHand.toLocaleString("en-IN")}</div>
          <Separator className="my-2" />
          <p className="text-xs text-muted-foreground">Available cash</p>
        </CardContent>
      </Card>
    </div>
  )
}
