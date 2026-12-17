import { useCallback, useEffect, useState } from 'react'
import { daysAgo } from './format'

import { DEFAULTS, isLedger, merge, type Customer, type Entry, type Ledger, type Settings } from './merge'
export { isLedger }
export type { Customer, Entry, Ledger }

// amount > 0 → دين جديد، amount < 0 → دفعة
const KEY = 'daftar:v1'
const DAY = 86_400_000

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36)

const makeSeed = (): Ledger => {
  const now = Date.now()
  const at = (d: number, h = 0) => now - d * DAY - h * 3_600_000
  const c = (id: string, name: string, phone: string, d: number): Customer => ({ id, name, phone, createdAt: at(d) })
  const e = (customerId: string, d: number, amount: number, item: string, h = 0): Entry => ({ id: uid() + customerId + d + h, customerId, ts: at(d, h), amount, item })
  return {
    customers: [
      c('c1', 'أحمد عثمان', '', 40), c('c2', 'مها إبراهيم', '', 30), c('c3', 'محمد الطيب', '', 45),
      c('c4', 'سلمى حسن', '', 20), c('c5', 'عبد الرحمن يوسف', '', 15),
    ],
    entries: [
      e('c1', 21, 11500, 'سكر'), e('c1', 21, 7000, 'زيت', 1), e('c1', 9, -5000, ''), e('c1', 3, 4200, 'شاي'),
      e('c2', 6, 12000, 'مواد تنظيف'), e('c2', 0, 3500, 'ألبان'),
      e('c3', 30, 16000, 'سكر'), e('c3', 30, 10000, 'دقيق', 1), e('c3', 16, -6000, ''),
      e('c4', 2, 7800, 'خبز'), e('c4', 0, -2000, ''),
      e('c5', 12, 9300, 'غاز'),
    ],
  }
}

const EMPTY: Ledger = { customers: [], entries: [] }

const load = (): Ledger | null => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (p && isLedger(p)) return p
  } catch { /* التخزين غير متاح */ }
  return null
}

const stamp = (l: Ledger): Ledger => {
  const u = Date.now()
  return { ...l, customers: l.customers.map((c) => ({ ...c, u })), entries: l.entries.map((e) => ({ ...e, u })) }
}

/** يستبدل الدفتر كاملاً ويسجّل ما أُزيل حتى ينتقل الحذف إلى بقية الهواتف */
const swap = (prev: Ledger, next: Ledger): Ledger => {
  const now = Date.now()
  const keep = new Set([...next.customers, ...next.entries].map((r) => r.id))
  const deleted = { ...prev.deleted }
  for (const r of [...prev.customers, ...prev.entries]) if (!keep.has(r.id)) deleted[r.id] = now
  const settings = next.settings ? { ...next.settings, u: now } : prev.settings
  return { ...stamp(next), deleted, settings }
}

export type RecordInput = { customerId?: string; newName?: string; newPhone?: string; amount: number; item: string }

export function useLedger() {
  const [saved] = useState(load)
  const [fresh, setFresh] = useState(!saved)
  const [ledger, setLedger] = useState<Ledger>(saved ?? EMPTY)

  useEffect(() => {
    if (fresh) return
    try { localStorage.setItem(KEY, JSON.stringify(ledger)) } catch { /* ignore */ }
  }, [ledger, fresh])

  const record = useCallback((input: RecordInput): string => {
    const customerId = input.customerId ?? uid()
    const now = Date.now()
    setLedger((prev) => {
      const customers = input.customerId
        ? prev.customers
        : [...prev.customers, { id: customerId, name: (input.newName ?? '').trim(), phone: (input.newPhone ?? '').trim(), createdAt: now, u: now }]
      const entry: Entry = { id: uid(), customerId, ts: now, amount: input.amount, item: input.item.trim(), u: now }
      return { ...prev, customers, entries: [entry, ...prev.entries] }
    })
    return customerId
  }, [])

  const drop = useCallback((id: string) => {
    setLedger((prev) => merge(prev, { ...EMPTY, deleted: { [id]: Date.now() } }))
  }, [])

  const updateCustomer = useCallback((id: string, patch: Partial<Pick<Customer, 'name' | 'phone'>>) => {
    setLedger((prev) => ({ ...prev, customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch, u: Date.now() } : c)) }))
  }, [])

  const updateEntry = useCallback((id: string, patch: Partial<Pick<Entry, 'amount' | 'item'>>) => {
    setLedger((prev) => ({ ...prev, entries: prev.entries.map((e) => (e.id === id ? { ...e, ...patch, u: Date.now() } : e)) }))
  }, [])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setLedger((prev) => ({ ...prev, settings: { ...DEFAULTS, ...prev.settings, ...patch, u: Date.now() } }))
  }, [])

  const replaceAll = useCallback((next: Ledger) => { setFresh(false); setLedger((prev) => swap(prev, next)) }, [])
  const clearAll = useCallback(() => replaceAll(EMPTY), [replaceAll])
  const restoreDemo = useCallback(() => replaceAll(makeSeed()), [replaceAll])
  const applyRemote = useCallback((remote: Ledger) => { setFresh(false); setLedger((prev) => merge(prev, remote)) }, [])

  return { ledger, fresh, record, drop, updateCustomer, updateEntry, updateSettings, replaceAll, clearAll, restoreDemo, applyRemote }
}

export type CustomerStat = {
  customer: Customer
  entries: Entry[]
  balance: number
  debts: number
  paid: number
  last: number
  late: boolean
}

export const statsOf = (ledger: Ledger): CustomerStat[] =>
  ledger.customers.map((customer) => {
    const entries = ledger.entries.filter((e) => e.customerId === customer.id).sort((a, b) => b.ts - a.ts)
    const debts = entries.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0)
    const paid = entries.filter((e) => e.amount < 0).reduce((s, e) => s - e.amount, 0)
    const balance = debts - paid
    const last = entries[0]?.ts ?? customer.createdAt
    return { customer, entries, balance, debts, paid, last, late: balance > 0 && daysAgo(last) >= (ledger.settings?.lateDays ?? DEFAULTS.lateDays) }
  })

export const itemNames = (ledger: Ledger) => {
  const count = new Map<string, number>()
  ledger.entries.forEach((e) => { if (e.item) count.set(e.item, (count.get(e.item) ?? 0) + 1) })
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name)
}
