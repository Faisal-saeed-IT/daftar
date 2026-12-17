let currency = 'ج.س'
export const setCurrency = (c: string) => { currency = c }
export const money = (n: number) => `${Math.abs(Math.round(n)).toLocaleString('en-US')} ${currency}`
export const toDigits = (v: string) => v.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 9)

const DAY = 86_400_000
const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime() }
export const daysAgo = (ts: number) => Math.round((startOfDay(Date.now()) - startOfDay(ts)) / DAY)

export const whenLabel = (ts: number) => {
  const d = daysAgo(ts)
  if (d <= 0) return 'اليوم'
  if (d === 1) return 'أمس'
  if (d === 2) return 'قبل يومين'
  if (d <= 10) return `قبل ${d} أيام`
  return `قبل ${d} يوماً`
}

export const dateLabel = (ts: number) =>
  new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }).format(ts)

/** يحوّل رقماً سودانياً (09xxxxxxx أو 9xxxxxxxx) إلى الصيغة الدولية بدون + */
export const normalizePhone = (raw: string) => {
  let d = raw.replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('0')) d = '249' + d.slice(1)
  else if (d.length === 9) d = '249' + d
  return d
}

export const waLink = (phone: string, text: string) => {
  const p = normalizePhone(phone)
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`
}

export const downloadFile = (name: string, content: string, type: string) => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const toCsv = (rows: (string | number)[][]) =>
  '﻿' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')
