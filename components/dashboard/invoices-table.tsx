"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { useInvoices, getInvoiceDataUrl } from "@/hooks/use-user-transactions"

export function InvoicesTable({ uid }: { uid: string }) {
  const invoices = useInvoices(uid)

  async function onDownload(id: string) {
    const dataUrl = await getInvoiceDataUrl(uid, id)
    if (!dataUrl) return
    const a = document.createElement("a")
    a.href = dataUrl
    a.download = `${id}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return (
    <Card className="bg-card">
      <CardHeader className="flex items-center justify-between">
        <CardTitle>Invoices</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Transaction</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>{inv.number}</TableCell>
                  <TableCell>{inv.transactionId}</TableCell>
                  <TableCell>₹{inv.amount.toLocaleString("en-IN")}</TableCell>
                  <TableCell>{inv.date}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => onDownload(inv.id)}>
                      Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {invoices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No invoices yet.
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
