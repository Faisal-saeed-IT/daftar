import { useMemo, useState, type ComponentType } from 'react'
import { ArrowRight, CalendarDays, ChevronLeft, Download, MessageCircle, Package, UserRound, Wallet } from 'lucide-react'
import { dateLabel, daysAgo, downloadFile, money, toCsv, waLink, whenLabel } from './format'
import type { CustomerStat, Ledger } from './store'

type ReportId = 'outstanding' | 'customer' | 'items' | 'period'

// لإضافة تقرير جديد: أضف عنصراً هنا، ثم حالة جديدة في ReportBody
const REPORTS: { id: ReportId; title: string; desc: string; icon: ComponentType<{ size?: number }> }[] = [
  { id: 'outstanding', title: 'المتبقي على العملاء', desc: 'من عليه كم، ومن تأخر في السداد', icon: Wallet },
  { id: 'customer', title: 'كشف حساب عميل', desc: 'كل ديون العميل ودفعاته ورصيده', icon: UserRound },
  { id: 'items', title: 'تقرير السلع', desc: 'أكثر السلع التي تُباع بالدين ومن اشتراها', icon: Package },
  { id: 'period', title: 'تقرير الفترة', desc: 'اليوم أو الأسبوع أو الشهر', icon: CalendarDays },
]

type Props = { ledger: Ledger; stats: CustomerStat[]; onToast: (t: string) => void }

function Actions({ title, text, rows, onToast }: { title: string; text: string; rows: (string | number)[][]; onToast: (t: string) => void }) {
  return (
    <div className="actions">
      <a className="btn wa" href={waLink('', text)} target="_blank" rel="noreferrer" onClick={() => onToast('تم فتح واتساب')}>
        <MessageCircle size={18} aria-hidden="true" /> مشاركة
      </a>
      <button className="btn ghost" onClick={() => { downloadFile(`${title}.csv`, toCsv(rows), 'text/csv;charset=utf-8'); onToast('تم تنزيل الملف') }}>
        <Download size={18} aria-hidden="true" /> ملف Excel
      </button>
    </div>
  )
}

export default function Reports({ ledger, stats, onToast }: Props) {
  const [report, setReport] = useState<ReportId | null>(null)
  const [customerId, setCustomerId] = useState<string>('')
  const [item, setItem] = useState<string | null>(null)
  const [period, setPeriod] = useState<'today' | '7' | '30' | 'all'>('today')

  const current = REPORTS.find((r) => r.id === report)

  const back = () => {
    if (report === 'items' && item) return setItem(null)
    setReport(null)
  }

  if (!current) {
    return (
      <section className="page">
        <header className="home-head">
          <span className="muted">التقارير</span>
          <strong className="big">اعرف وضع دفترك</strong>
          <span className="muted small">اختر التقرير الذي تريده</span>
        </header>
        <ul className="rows">
          {REPORTS.map(({ id, title, desc, icon: Icon }) => (
            <li key={id}>
              <button className="row" onClick={() => setReport(id)}>
                <span className="avatar" aria-hidden="true"><Icon size={22} /></span>
                <span className="row-main"><strong>{title}</strong><span className="muted small">{desc}</span></span>
                <ChevronLeft size={20} className="muted" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <section className="page">
      <header className="bar">
        <button className="icon-btn" onClick={back} aria-label="رجوع"><ArrowRight size={22} /></button>
        <strong>{item ? `سلعة: ${item}` : current.title}</strong>
      </header>
      <ReportBody
        id={current.id} ledger={ledger} stats={stats} onToast={onToast}
        customerId={customerId || stats[0]?.customer.id || ''} setCustomerId={setCustomerId}
        item={item} setItem={setItem} period={period} setPeriod={setPeriod}
      />
    </section>
  )
}

type BodyProps = Props & {
  id: ReportId
  customerId: string; setCustomerId: (v: string) => void
  item: string | null; setItem: (v: string | null) => void
  period: 'today' | '7' | '30' | 'all'; setPeriod: (v: 'today' | '7' | '30' | 'all') => void
}

function ReportBody({ id, ledger, stats, onToast, customerId, setCustomerId, item, setItem, period, setPeriod }: BodyProps) {
  const byId = useMemo(() => new Map(ledger.customers.map((c) => [c.id, c])), [ledger.customers])
  const nameOf = (cid: string) => byId.get(cid)?.name ?? '—'

  if (id === 'outstanding') {
    const owing = stats.filter((s) => s.balance > 0).sort((a, b) => b.balance - a.balance)
    const total = owing.reduce((s, x) => s + x.balance, 0)
    const max = Math.max(...owing.map((s) => s.balance), 1)
    const lateTotal = owing.filter((s) => s.late).reduce((s, x) => s + x.balance, 0)
    const text = [`تقرير المتبقي على العملاء — ${dateLabel(Date.now())}`, ...owing.map((s) => `• ${s.customer.name}: ${money(s.balance)}${s.late ? ' (متأخر)' : ''}`), `الإجمالي: ${money(total)}`].join('\n')
    const rows: (string | number)[][] = [['العميل', 'المتبقي', 'آخر حركة', 'متأخر'], ...owing.map((s) => [s.customer.name, s.balance, dateLabel(s.last), s.late ? 'نعم' : 'لا']), ['الإجمالي', total, '', '']]
    return (
      <>
        <div className="balance-card"><span className="muted">إجمالي المتبقي</span><strong className="big">{money(total)}</strong>
          {lateTotal > 0 && <span className="badge">منها متأخر: {money(lateTotal)}</span>}</div>
        <ul className="bars">
          {owing.map((s) => (
            <li key={s.customer.id}>
              <span className="bar-label">{s.customer.name}</span>
              <strong className={s.late ? 'bar-value late-text' : 'bar-value'}>{money(s.balance)}</strong>
              <span className="bar-track"><span className={s.late ? 'bar-fill late' : 'bar-fill'} style={{ width: `${(s.balance / max) * 100}%` }} /></span>
            </li>
          ))}
          {owing.length === 0 && <li className="empty">لا يوجد متبقٍ على أحد 🎉</li>}
        </ul>
        <Actions title="المتبقي-على-العملاء" text={text} rows={rows} onToast={onToast} />
      </>
    )
  }

  if (id === 'customer') {
    const s = stats.find((x) => x.customer.id === customerId)
    if (!s) return <p className="empty">لا يوجد عملاء بعد.</p>
    const text = [`كشف حساب: ${s.customer.name}`, ...s.entries.map((e) => `• ${dateLabel(e.ts)} — ${e.amount > 0 ? `${e.item || 'دين'}: ${money(e.amount)}` : `دفعة: ${money(e.amount)}`}`), `المتبقي: ${money(s.balance)}`].join('\n')
    const rows: (string | number)[][] = [['التاريخ', 'البيان', 'دين', 'دفعة'], ...[...s.entries].reverse().map((e) => [dateLabel(e.ts), e.item || (e.amount > 0 ? 'دين' : 'دفعة'), e.amount > 0 ? e.amount : '', e.amount < 0 ? -e.amount : '']), ['الإجمالي', '', s.debts, s.paid], ['المتبقي', s.balance, '', '']]
    return (
      <>
        <div className="chips scroll" role="radiogroup" aria-label="العميل">
          {stats.map((x) => (
            <button key={x.customer.id} role="radio" aria-checked={x.customer.id === customerId} className={x.customer.id === customerId ? 'chip on' : 'chip'} onClick={() => setCustomerId(x.customer.id)}>{x.customer.name}</button>
          ))}
        </div>
        <div className="stats three">
          <div><span className="muted small">الديون</span><strong className="debt">{money(s.debts)}</strong></div>
          <div><span className="muted small">المدفوع</span><strong className="paid">{money(s.paid)}</strong></div>
          <div><span className="muted small">المتبقي</span><strong className={s.late ? 'late-text' : ''}>{money(s.balance)}</strong></div>
        </div>
        <ul className="history">
          {s.entries.map((e) => (
            <li key={e.id}>
              <span className="history-main"><strong>{e.amount > 0 ? e.item || 'دين' : 'دفعة'}</strong><span className="muted small">{dateLabel(e.ts)}</span></span>
              <strong className={e.amount > 0 ? 'debt' : 'paid'}>{e.amount > 0 ? '+' : '−'} {money(e.amount)}</strong>
            </li>
          ))}
          {s.entries.length === 0 && <li className="empty">لا توجد حركات.</li>}
        </ul>
        <Actions title={`كشف-${s.customer.name}`} text={text} rows={rows} onToast={onToast} />
      </>
    )
  }

  if (id === 'items') {
    const debts = ledger.entries.filter((e) => e.amount > 0)
    if (item) {
      const list = debts.filter((e) => (e.item || 'بدون اسم') === item).sort((a, b) => b.ts - a.ts)
      const total = list.reduce((s, e) => s + e.amount, 0)
      const buyers = new Map<string, number>()
      list.forEach((e) => buyers.set(e.customerId, (buyers.get(e.customerId) ?? 0) + e.amount))
      const text = [`تقرير سلعة: ${item}`, `الإجمالي: ${money(total)} (${list.length} عملية)`, ...[...buyers.entries()].map(([cid, v]) => `• ${nameOf(cid)}: ${money(v)}`)].join('\n')
      const rows: (string | number)[][] = [['التاريخ', 'العميل', 'المبلغ'], ...list.map((e) => [dateLabel(e.ts), nameOf(e.customerId), e.amount])]
      return (
        <>
          <div className="stats">
            <div><span className="muted small">إجمالي الدين</span><strong className="debt">{money(total)}</strong></div>
            <div><span className="muted small">عدد العمليات</span><strong>{list.length}</strong></div>
          </div>
          <h3 className="section-title">من اشتراها</h3>
          <ul className="history">
            {[...buyers.entries()].sort((a, b) => b[1] - a[1]).map(([cid, v]) => (
              <li key={cid}><span className="history-main"><strong>{nameOf(cid)}</strong></span><strong className="debt">{money(v)}</strong></li>
            ))}
          </ul>
          <Actions title={`سلعة-${item}`} text={text} rows={rows} onToast={onToast} />
        </>
      )
    }
    const groups = new Map<string, { total: number; count: number }>()
    debts.forEach((e) => {
      const k = e.item || 'بدون اسم'
      const g = groups.get(k) ?? { total: 0, count: 0 }
      groups.set(k, { total: g.total + e.amount, count: g.count + 1 })
    })
    const sorted = [...groups.entries()].sort((a, b) => b[1].total - a[1].total)
    const max = Math.max(...sorted.map(([, g]) => g.total), 1)
    const text = ['تقرير السلع (بالدين)', ...sorted.map(([k, g]) => `• ${k}: ${money(g.total)} (${g.count})`)].join('\n')
    const rows: (string | number)[][] = [['السلعة', 'عدد العمليات', 'الإجمالي'], ...sorted.map(([k, g]) => [k, g.count, g.total])]
    return (
      <>
        <p className="muted small">اضغط على سلعة لترى من اشتراها.</p>
        <ul className="rows">
          {sorted.map(([k, g]) => (
            <li key={k}>
              <button className="row" onClick={() => setItem(k)}>
                <span className="row-main"><strong>{k}</strong><span className="muted small">{g.count} عملية</span>
                  <span className="bar-track thin"><span className="bar-fill" style={{ width: `${(g.total / max) * 100}%` }} /></span></span>
                <strong>{money(g.total)}</strong>
              </button>
            </li>
          ))}
          {sorted.length === 0 && <li className="empty">لا توجد سلع مسجلة بعد. أضف اسم السلعة عند تسجيل الدين.</li>}
        </ul>
        <Actions title="تقرير-السلع" text={text} rows={rows} onToast={onToast} />
      </>
    )
  }

  // period
  const limit = period === 'today' ? 0 : period === '7' ? 6 : period === '30' ? 29 : Infinity
  const list = ledger.entries.filter((e) => daysAgo(e.ts) <= limit).sort((a, b) => b.ts - a.ts)
  const newDebts = list.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0)
  const paid = list.filter((e) => e.amount < 0).reduce((s, e) => s - e.amount, 0)
  const label = { today: 'اليوم', '7': 'آخر 7 أيام', '30': 'آخر 30 يوماً', all: 'كل الفترات' }[period]
  const text = [`تقرير ${label}`, `ديون جديدة: ${money(newDebts)}`, `تم تحصيله: ${money(paid)}`, `الصافي: ${newDebts - paid >= 0 ? '+' : '−'} ${money(newDebts - paid)}`].join('\n')
  const rows: (string | number)[][] = [['التاريخ', 'العميل', 'البيان', 'دين', 'دفعة'], ...list.map((e) => [dateLabel(e.ts), nameOf(e.customerId), e.item || (e.amount > 0 ? 'دين' : 'دفعة'), e.amount > 0 ? e.amount : '', e.amount < 0 ? -e.amount : ''])]
  return (
    <>
      <div className="chips scroll" role="radiogroup" aria-label="الفترة">
        {([['today', 'اليوم'], ['7', '7 أيام'], ['30', '30 يوماً'], ['all', 'الكل']] as const).map(([k, t]) => (
          <button key={k} role="radio" aria-checked={period === k} className={period === k ? 'chip on' : 'chip'} onClick={() => setPeriod(k)}>{t}</button>
        ))}
      </div>
      <div className="stats three">
        <div><span className="muted small">ديون جديدة</span><strong className="debt">{money(newDebts)}</strong></div>
        <div><span className="muted small">تم تحصيله</span><strong className="paid">{money(paid)}</strong></div>
        <div><span className="muted small">الصافي</span><strong>{newDebts - paid >= 0 ? '+' : '−'} {money(newDebts - paid)}</strong></div>
      </div>
      <ul className="history">
        {list.map((e) => (
          <li key={e.id}>
            <span className="history-main"><strong>{nameOf(e.customerId)}</strong><span className="muted small">{e.amount > 0 ? e.item || 'دين' : 'دفعة'} · {whenLabel(e.ts)}</span></span>
            <strong className={e.amount > 0 ? 'debt' : 'paid'}>{e.amount > 0 ? '+' : '−'} {money(e.amount)}</strong>
          </li>
        ))}
        {list.length === 0 && <li className="empty">لا توجد حركات في هذه الفترة.</li>}
      </ul>
      <Actions title={`تقرير-${label}`} text={text} rows={rows} onToast={onToast} />
    </>
  )
}
