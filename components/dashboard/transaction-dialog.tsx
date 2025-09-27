"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addTransaction, type TxType } from "@/hooks/use-user-transactions"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"

const defaultDate = () => format(new Date(), "yyyy-MM-dd")

export function TransactionDialog({ uid }: { uid: string }) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<TxType>("expense")
  const [category, setCategory] = useState("General")
  const [amount, setAmount] = useState<string>("")
  const [date, setDate] = useState<string>(defaultDate())
  const [description, setDescription] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  async function handleAdd() {
    if (!amount) return
    setLoading(true)
    try {
      await addTransaction(uid, {
        type,
        category,
        amount: Number(amount),
        date: date, // ISO yyyy-MM-dd
        description,
      })
      toast({ title: "Transaction added", description: `${type} · ${category}` })
      setOpen(false)
      setAmount("")
      setDescription("")
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Add Transaction</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Transaction</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid gap-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v: TxType) => setType(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Category</Label>
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Sales, Payroll, Tools"
            />
          </div>
          <div className="grid gap-2">
            <Label>Amount (INR)</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" step="0.01" />
            <p className="text-xs text-muted-foreground">
              Enter amount in INR. We'll display as ₹ with Indian formatting.
            </p>
          </div>
          <div className="grid gap-2">
            <Label>Date</Label>
            <Input value={date} onChange={(e) => setDate(e.target.value)} type="date" />
          </div>
          <div className="grid gap-2">
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleAdd} disabled={loading || !amount}>
            {loading ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
