// دمج دفترين: يُستخدم في الهاتف وفي الخادم. الأحدث يغلب، والحذف يُحفظ حتى لا يعود المحذوف.
export type Customer = { id: string; name: string; phone: string; createdAt: number; u?: number }
export type Entry = { id: string; customerId: string; ts: number; amount: number; item: string; u?: number }
export type Settings = { lateDays: number; currency: string; u?: number }
export type Ledger = { customers: Customer[]; entries: Entry[]; deleted?: Record<string, number>; settings?: Settings }

export const DEFAULTS: Settings = { lateDays: 14, currency: 'ج.س' }

export function merge(a: Ledger, b: Ledger): Ledger {
  const deleted: Record<string, number> = { ...a.deleted }
  for (const [id, t] of Object.entries(b.deleted ?? {})) deleted[id] = Math.max(t, deleted[id] ?? 0)

  const pick = <T extends { id: string; u?: number }>(x: T[], y: T[]) => {
    const map = new Map<string, T>()
    for (const r of [...x, ...y]) {
      const old = map.get(r.id)
      if (!old || (r.u ?? 0) > (old.u ?? 0)) map.set(r.id, r)
    }
    return [...map.values()].filter((r) => !deleted[r.id] || (r.u ?? 0) > deleted[r.id])
  }

  const customers = pick(a.customers, b.customers).sort((x, y) => x.createdAt - y.createdAt || x.id.localeCompare(y.id))
  const alive = new Set(customers.map((c) => c.id))
  const entries = pick(a.entries, b.entries).filter((e) => alive.has(e.customerId)).sort((x, y) => y.ts - x.ts || x.id.localeCompare(y.id))
  const settings = (b.settings?.u ?? 0) > (a.settings?.u ?? 0) ? b.settings : a.settings ?? b.settings
  return { customers, entries, deleted, settings }
}

export const isLedger = (v: unknown): v is Ledger => {
  const l = v as Ledger
  return !!l && Array.isArray(l.customers) && Array.isArray(l.entries)
    && l.customers.every((c) => typeof c?.id === 'string' && typeof c.name === 'string')
    && l.entries.every((e) => typeof e?.id === 'string' && typeof e.customerId === 'string' && Number.isFinite(e.amount) && Number.isFinite(e.ts))
}
