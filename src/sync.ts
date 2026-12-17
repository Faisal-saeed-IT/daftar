import { useCallback, useEffect, useRef, useState } from 'react'
import { isLedger, merge, type Ledger } from './merge'

const KEY = 'daftar:sync'
const ABC = 'abcdefghijkmnpqrstuvwxyz23456789'
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(24))].map((n) => ABC[n % ABC.length]).join('')
export const cleanCode = (v: string) => v.toLowerCase().replace(/[\s-]/g, '')
const stored = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }

export function useSync(ledger: Ledger, apply: (remote: Ledger) => void) {
  const [code, setCode] = useState(stored)
  const [status, setStatus] = useState('')
  const latest = useRef(ledger)
  latest.current = ledger

  const run = useCallback(async () => {
    if (!code) return
    try {
      const res = await fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json', 'x-sync-code': code }, body: JSON.stringify(latest.current) })
      if (res.status === 503) return setStatus('المزامنة غير مفعّلة على الخادم بعد')
      const data: unknown = await res.json()
      if (!res.ok || !isLedger(data)) throw new Error('sync')
      // لا نحدّث الحالة إلا إذا وصل جديد، حتى لا تتكرر المزامنة بلا نهاية
      if (JSON.stringify(merge(latest.current, data)) !== JSON.stringify(merge(latest.current, latest.current))) apply(data)
      setStatus(`آخر مزامنة ${new Date().toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' })}`)
    } catch {
      setStatus('تعذرت المزامنة، سنحاول مجدداً. بياناتك محفوظة على الهاتف')
    }
  }, [code, apply])

  useEffect(() => { const t = window.setTimeout(run, 1200); return () => window.clearTimeout(t) }, [ledger, run])
  useEffect(() => {
    const t = window.setInterval(run, 60_000)
    window.addEventListener('online', run)
    document.addEventListener('visibilitychange', run)
    return () => { window.clearInterval(t); window.removeEventListener('online', run); document.removeEventListener('visibilitychange', run) }
  }, [run])

  const connect = (next: string) => {
    try { if (next) localStorage.setItem(KEY, next); else localStorage.removeItem(KEY) } catch { /* ignore */ }
    setStatus(''); setCode(next)
  }
  return { code, status, connect }
}
