"use client"

import { useAuthUser } from "@/hooks/use-auth-user"
import { AuthPanel } from "@/components/auth/auth-panel"
import { Button } from "@/components/ui/button"
import { SummaryCards } from "@/components/dashboard/summary-cards"
import { MonthlyBarChart, CategoryPieChart } from "@/components/dashboard/charts"
import { TransactionDialog } from "@/components/dashboard/transaction-dialog"
import { TransactionsTable } from "@/components/dashboard/transactions-table"
import { getFirebaseAuth } from "@/lib/firebase"
import { signOut } from "firebase/auth"
import {
  useKPIs,
  useMonthlySeries,
  useCategoryBreakdownMTD,
  useUserTransactions,
  useCashInHand,
  useUserRole,
  exportTransactionsCSV,
  generatePDFReport,
  setCashInHand,
} from "@/hooks/use-user-transactions"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { AuditLogs } from "@/components/dashboard/audit-logs"
import { InvoicesTable } from "@/components/dashboard/invoices-table"
import { useState, useEffect } from "react"

export default function Page() {
  const { user, loading } = useAuthUser()
  const { transactions, loading: txLoading } = useUserTransactions(user?.uid)
  const cashInHand = useCashInHand(user?.uid)
  const role = useUserRole(user?.uid)
  const kpis = useKPIs(transactions, cashInHand)
  const barSeries = useMonthlySeries(transactions)
  const pieSeries = useCategoryBreakdownMTD(transactions)

  const [cashDialogOpen, setCashDialogOpen] = useState(false)
  const [cashInput, setCashInput] = useState<string>("")

  useEffect(() => {
    setCashInput(String(cashInHand || 0))
  }, [cashInHand])

  if (loading) {
    return <div className="p-6">Loading...</div>
  }

  if (!user) {
    return <AuthPanel />
  }

  const canEdit = role === "CEO" || role === "CFO"

  return (
    <main className="px-4 py-6 md:px-8 space-y-6">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-xl md:text-2xl font-semibold text-balance">JetFin Command</h1>
          <p className="text-sm text-muted-foreground">Real-time financial OS for your company</p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && <TransactionDialog uid={user.uid} />}
          <Button variant="outline" onClick={() => exportTransactionsCSV(transactions)}>
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => generatePDFReport(transactions, cashInHand, "monthly")}>
            PDF (Monthly)
          </Button>
          <Button variant="outline" onClick={() => generatePDFReport(transactions, cashInHand, "quarterly")}>
            PDF (Quarterly)
          </Button>
          <Button variant="outline" onClick={() => signOut(getFirebaseAuth())}>
            Sign out
          </Button>
        </div>
      </header>

      <section>
        <SummaryCards
          totalIncome={kpis.totalIncome}
          totalExpenses={kpis.totalExpenses}
          netBalance={kpis.netBalance}
          cashInHand={kpis.cashInHand}
          trendPct={kpis.trendPct}
          onEditCash={canEdit ? () => setCashDialogOpen(true) : undefined}
        />
      </section>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="logs">Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-4">
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MonthlyBarChart data={barSeries} />
            <CategoryPieChart data={pieSeries} />
          </section>
        </TabsContent>

        <TabsContent value="transactions">
          <TransactionsTable uid={user.uid} transactions={transactions} />
        </TabsContent>

        <TabsContent value="invoices">
          <InvoicesTable uid={user.uid} />
        </TabsContent>

        <TabsContent value="logs">
          <AuditLogs uid={user.uid} />
        </TabsContent>
      </Tabs>

      {txLoading && <div className="text-sm text-muted-foreground">Syncing data...</div>}

      {/* Cash in Hand dialog */}
      <Dialog open={cashDialogOpen} onOpenChange={setCashDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Cash in Hand</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={cashInput}
              onChange={(e) => setCashInput(e.target.value)}
              placeholder="Enter amount in INR"
            />
            <p className="text-xs text-muted-foreground">We’ll display this as ₹ with Indian formatting.</p>
          </div>
          <DialogFooter>
            <Button
              onClick={async () => {
                await setCashInHand(user.uid, Number(cashInput || 0))
                setCashDialogOpen(false)
              }}
              disabled={!canEdit}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
