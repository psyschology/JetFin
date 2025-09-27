"use client"

import { useEffect, useMemo, useState } from "react"
import { getFirebaseDb } from "@/lib/firebase"
import { onValue, ref, push, set, remove, type DatabaseReference } from "firebase/database"
import { format, parseISO } from "date-fns"
import { jsPDF } from "jspdf"
import { get } from "firebase/database"

export type TxType = "income" | "expense"
export type Transaction = {
  id: string
  type: TxType
  category: string
  amount: number
  date: string // ISO string
  description?: string
  invoiceId?: string
  createdAt: number // epoch ms
}

function txPath(uid: string) {
  return `users/${uid}/transactions`
}

export function useUserTransactions(uid?: string | null) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState<boolean>(!!uid)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!uid) {
      setTransactions([])
      setLoading(false)
      return
    }
    const db = getFirebaseDb()
    const r = ref(db, txPath(uid))
    const unsub = onValue(
      r,
      (snap) => {
        const val = snap.val() || {}
        const items: Transaction[] = Object.entries(val).map(([id, item]: any) => ({
          id,
          ...item,
        }))
        // newest first
        items.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
        setTransactions(items)
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
    return () => unsub()
  }, [uid])

  return { transactions, loading, error }
}

export async function addTransaction(uid: string, data: Omit<Transaction, "id" | "createdAt">) {
  const db = getFirebaseDb()
  const listRef: DatabaseReference = ref(db, txPath(uid))
  const node = push(listRef)
  const record: Transaction = {
    id: node.key!,
    createdAt: Date.now(),
    ...data,
  }
  await set(node, record)
  await writeLog(uid, { action: "add", performedBy: uid, timestamp: Date.now(), transactionId: record.id })
  return record
}

export async function updateTransaction(uid: string, tx: Transaction) {
  const db = getFirebaseDb()
  const itemRef = ref(db, `${txPath(uid)}/${tx.id}`)
  await set(itemRef, tx)
  await writeLog(uid, { action: "update", performedBy: uid, timestamp: Date.now(), transactionId: tx.id })
  return tx
}

export async function deleteTransaction(uid: string, id: string) {
  const db = getFirebaseDb()
  const itemRef = ref(db, `${txPath(uid)}/${id}`)
  await remove(itemRef)
  await writeLog(uid, { action: "delete", performedBy: uid, timestamp: Date.now(), transactionId: id })
}

// Role-based access
export type UserRole = "CEO" | "CFO" | "finance"
function rolePath(uid: string) {
  return `users/${uid}/profile/role`
}
export function useUserRole(uid?: string | null) {
  const [role, setRole] = useState<UserRole | null>(null)
  useEffect(() => {
    if (!uid) {
      setRole(null)
      return
    }
    const db = getFirebaseDb()
    const r = ref(db, rolePath(uid))
    const unsub = onValue(r, (snap) => {
      const val = snap.val() as UserRole | null
      setRole(val ?? "CEO")
    })
    return () => unsub()
  }, [uid])
  return role
}

// Cash in hand
function cashPath(uid: string) {
  return `users/${uid}/cashInHand`
}
export function useCashInHand(uid?: string | null) {
  const [cash, setCash] = useState<number>(0)
  useEffect(() => {
    if (!uid) {
      setCash(0)
      return
    }
    const db = getFirebaseDb()
    const r = ref(db, cashPath(uid))
    const unsub = onValue(r, (snap) => setCash(Number(snap.val() ?? 0)))
    return () => unsub()
  }, [uid])
  return cash
}
export async function setCashInHand(uid: string, value: number) {
  const db = getFirebaseDb()
  await set(ref(db, cashPath(uid)), value)
}

// Audit Logs
export type AuditLog = {
  id: string
  transactionId?: string
  action: "add" | "update" | "delete" | "invoice_create"
  performedBy: string
  timestamp: number
}
function logsPath(uid: string) {
  return `users/${uid}/auditLogs`
}
async function writeLog(uid: string, log: Omit<AuditLog, "id">) {
  const db = getFirebaseDb()
  const node = push(ref(db, logsPath(uid)))
  await set(node, { id: node.key!, ...log })
}
export function useAuditLogs(uid?: string | null) {
  const [logs, setLogs] = useState<AuditLog[]>([])
  useEffect(() => {
    if (!uid) {
      setLogs([])
      return
    }
    const db = getFirebaseDb()
    const r = ref(db, logsPath(uid))
    const unsub = onValue(r, (snap) => {
      const val = snap.val() || {}
      const arr: AuditLog[] = Object.values(val)
      arr.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0))
      setLogs(arr)
    })
    return () => unsub()
  }, [uid])
  return logs
}

// Invoices
export type Invoice = {
  id: string
  transactionId: string
  number: string
  by: string
  createdAt: number
  amount: number
  description?: string
  date: string // ISO
  pdfDataUrl: string
}
function invoicesPath(uid: string) {
  return `users/${uid}/invoices`
}
export function useInvoices(uid?: string | null) {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  useEffect(() => {
    if (!uid) {
      setInvoices([])
      return
    }
    const db = getFirebaseDb()
    const r = ref(db, invoicesPath(uid))
    const unsub = onValue(r, (snap) => {
      const val = snap.val() || {}
      const items: Invoice[] = Object.values(val)
      items.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      setInvoices(items)
    })
    return () => unsub()
  }, [uid])
  return invoices
}

export async function generateInvoice(uid: string, tx: Transaction, performedBy: string) {
  // Guard: only income
  if (tx.type !== "income") throw new Error("Invoices are only for income transactions")

  // Build PDF with jsPDF
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text("JetFin Command - Invoice", 14, 20)
  doc.setFontSize(11)
  doc.text(`Invoice Date: ${tx.date}`, 14, 32)
  doc.text(`Invoice For: ${tx.description || tx.category}`, 14, 40)
  doc.text(`Amount (INR): ₹${tx.amount.toLocaleString("en-IN")}`, 14, 48)
  doc.text(`Category: ${tx.category}`, 14, 56)
  doc.text(`Transaction ID: ${tx.id}`, 14, 64)
  const pdfDataUrl = doc.output("datauristring")

  // Store invoice
  const db = getFirebaseDb()
  const node = push(ref(db, invoicesPath(uid)))
  const invoiceId = node.key!
  const number = `INV-${new Date().getFullYear()}-${invoiceId.slice(-6).toUpperCase()}`
  const record: Invoice = {
    id: invoiceId,
    transactionId: tx.id,
    number,
    by: performedBy,
    createdAt: Date.now(),
    amount: tx.amount,
    description: tx.description ?? tx.category,
    date: tx.date,
    pdfDataUrl,
  }
  await set(node, record)

  // Link invoice to transaction
  await set(ref(db, `${txPath(uid)}/${tx.id}/invoiceId`), invoiceId)

  // Audit log
  await writeLog(uid, {
    action: "invoice_create",
    transactionId: tx.id,
    performedBy: performedBy,
    timestamp: Date.now(),
  })

  return record
}

export async function getInvoiceDataUrl(uid: string, invoiceId: string) {
  const db = getFirebaseDb()
  const snap = await get(ref(db, `${invoicesPath(uid)}/${invoiceId}/pdfDataUrl`))
  return snap.val() as string | null
}

// CSV Export
export function exportTransactionsCSV(transactions: Transaction[]) {
  const headers = ["id", "type", "category", "amount_inr", "date", "description", "invoiceId", "createdAt"]
  const rows = transactions.map((t) => [
    t.id,
    t.type,
    t.category,
    String(t.amount),
    t.date,
    t.description ?? "",
    t.invoiceId ?? "",
    String(t.createdAt),
  ])
  const csv = [headers, ...rows].map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `jetfin-transactions-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// PDF Report (monthly/quarterly)
type ReportPeriod = "monthly" | "quarterly"
export function generatePDFReport(transactions: Transaction[], cashInHand: number, period: ReportPeriod) {
  const doc = new jsPDF()
  const now = new Date()
  const title =
    period === "monthly"
      ? `Financial Report - ${format(now, "MMMM yyyy")}`
      : `Financial Report - Q${Math.floor(now.getMonth() / 3) + 1} ${now.getFullYear()}`
  doc.setFontSize(16)
  doc.text(`JetFin Command`, 14, 18)
  doc.setFontSize(12)
  doc.text(title, 14, 26)

  // Filter period
  const filtered = transactions.filter((t) => {
    const d = parseISO(`${t.date}T00:00:00.000Z`)
    if (period === "monthly") {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    } else {
      const q = Math.floor(d.getMonth() / 3)
      const curQ = Math.floor(now.getMonth() / 3)
      return d.getFullYear() === now.getFullYear() && q === curQ
    }
  })

  const income = filtered.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)
  const expense = filtered.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0)
  const net = income - expense

  doc.text(`Income (INR): ₹${income.toLocaleString("en-IN")}`, 14, 40)
  doc.text(`Expenses (INR): ₹${expense.toLocaleString("en-IN")}`, 14, 48)
  doc.text(`Net Balance (INR): ₹${net.toLocaleString("en-IN")}`, 14, 56)
  doc.text(`Cash in Hand (INR): ₹${cashInHand.toLocaleString("en-IN")}`, 14, 64)

  // Simple top categories
  const cat = new Map<string, number>()
  for (const t of filtered) {
    cat.set(t.category, (cat.get(t.category) || 0) + (t.type === "expense" ? t.amount : 0))
  }
  const categories = Array.from(cat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
  let y = 78
  doc.text("Top Expense Categories:", 14, y)
  y += 8
  categories.forEach(([name, val]) => {
    doc.text(`- ${name}: ₹${val.toLocaleString("en-IN")}`, 18, y)
    y += 8
  })

  doc.save(`jetfin-report-${period}-${now.toISOString().slice(0, 10)}.pdf`)
}

// KPIs: now compute totals + trends vs. last month and include cash in hand
export type KPIs = {
  totalIncome: number
  totalExpenses: number
  netBalance: number
  cashInHand: number
  trendPct: number // net MTD vs last month MTD percentage change
}
export function useKPIs(transactions: Transaction[], cashInHand: number): KPIs {
  const now = new Date()
  const ym = format(now, "yyyy-MM")
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const ymPrev = format(lastMonth, "yyyy-MM")
  return useMemo(() => {
    let totalIncome = 0
    let totalExpenses = 0
    let mtdNet = 0
    let prevNet = 0

    for (const t of transactions) {
      if (t.type === "income") totalIncome += t.amount
      else totalExpenses += t.amount

      const monthKey = t.date?.slice(0, 7)
      const signed = t.type === "income" ? t.amount : -t.amount
      if (monthKey === ym) mtdNet += signed
      if (monthKey === ymPrev) prevNet += signed
    }

    const netBalance = totalIncome - totalExpenses
    const trendPct =
      prevNet === 0 ? (mtdNet > 0 ? 100 : mtdNet < 0 ? -100 : 0) : ((mtdNet - prevNet) / Math.abs(prevNet)) * 100

    return { totalIncome, totalExpenses, netBalance, cashInHand, trendPct }
  }, [transactions, cashInHand, ym, ymPrev])
}

export function useMonthlySeries(transactions: Transaction[]) {
  // Last 12 months totals
  const now = new Date()
  const months = Array.from({ length: 12 }).map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1)
    return format(d, "yyyy-MM")
  })
  const map = new Map<string, { income: number; expense: number }>()
  months.forEach((m) => map.set(m, { income: 0, expense: 0 }))
  for (const t of transactions) {
    const ym = t.date?.slice(0, 7)
    if (!map.has(ym)) continue
    const m = map.get(ym)!
    if (t.type === "income") m.income += t.amount
    else m.expense += t.amount
  }
  return months.map((m) => ({
    month: format(parseISO(`${m}-01`), "MMM yy"),
    income: map.get(m)!.income,
    expense: map.get(m)!.expense,
  }))
}

export function useCategoryBreakdownMTD(transactions: Transaction[]) {
  const now = new Date()
  const ym = format(now, "yyyy-MM")
  const cat = new Map<string, number>()
  for (const t of transactions) {
    if (t.type === "expense" && t.date?.startsWith(ym)) {
      cat.set(t.category, (cat.get(t.category) || 0) + t.amount)
    }
  }
  return Array.from(cat.entries()).map(([name, value]) => ({ name, value }))
}
