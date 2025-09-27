"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { deleteTransaction, generateInvoice, getInvoiceDataUrl, type Transaction } from "@/hooks/use-user-transactions"
import { useUserRole } from "@/hooks/use-user-transactions"

export function TransactionsTable({ uid, transactions }: { uid: string; transactions: Transaction[] }) {
  const latest = transactions.slice(0, 10)
  const role = useUserRole(uid)
  const canEdit = role === "CEO" || role === "CFO"

  async function onDelete(id: string) {
    if (!canEdit) return
    await deleteTransaction(uid, id)
  }

  async function onCreateInvoice(tx: Transaction) {
    await generateInvoice(uid, tx, uid)
  }

  async function onDownloadInvoice(invoiceId: string) {
    const dataUrl = await getInvoiceDataUrl(uid, invoiceId)
    if (!dataUrl) return
    const a = document.createElement("a")
    a.href = dataUrl
    a.download = `${invoiceId}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return (
    <Card className="bg-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Transactions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {latest.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className={t.type === "income" ? "text-green-500" : "text-red-500"}>{t.type}</TableCell>
                  <TableCell>{t.category}</TableCell>
                  <TableCell>{t.description || "-"}</TableCell>
                  <TableCell>₹{t.amount.toLocaleString("en-IN")}</TableCell>
                  <TableCell>{t.date}</TableCell>
                  <TableCell className="text-right">
                    {t.type === "income" && !t.invoiceId && (
                      <Button variant="ghost" size="sm" onClick={() => onCreateInvoice(t)} disabled={!canEdit}>
                        Create Invoice
                      </Button>
                    )}
                    {t.invoiceId && (
                      <Button variant="ghost" size="sm" onClick={() => onDownloadInvoice(t.invoiceId!)}>
                        Download
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => onDelete(t.id)} disabled={!canEdit}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {latest.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    No transactions yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
