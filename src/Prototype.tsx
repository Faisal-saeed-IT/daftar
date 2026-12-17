import { useMemo, useRef, useState } from 'react'
import { ArrowRight, BarChart3, BookOpen, Check, Delete, Download, Pencil, Search, MessageCircle, MoreHorizontal, Plus, Smartphone, Trash2, Upload } from 'lucide-react'
import Reports from './Reports'
import Sheet from './Sheet'
import { DEFAULTS } from './merge'
import { cleanCode, newCode, useSync } from './sync'
import { dateLabel, downloadFile, money, setCurrency, toDigits, waLink, whenLabel } from './format'
import { useInstall } from './install'
import { isLedger, itemNames, statsOf, useLedger } from './store'

type Screen = 'home' | 'customer' | 'add' | 'remind' | 'reports' | 'more'
type Mode = 'debt' | 'payment'

export default function Prototype() {
  const { ledger, fresh, record, drop, updateCustomer, updateEntry, updateSettings, replaceAll, clearAll, restoreDemo, applyRemote } = useLedger()
  const sync = useSync(ledger, applyRemote)
  const settings = { ...DEFAULTS, ...ledger.settings }
  setCurrency(settings.currency)
  const [query, setQuery] = useState('')
  const [ask, setAsk] = useState<{ title: string; ok: string; run: () => void } | null>(null)
  const [editC, setEditC] = useState<{ id: string; name: string; phone: string } | null>(null)
  const [editE, setEditE] = useState<{ id: string; amount: string; item: string; sign: number } | null>(null)
  const [joinCode, setJoinCode] = useState<string | null>(null)
  const { canInstall, installed, install } = useInstall()
  // اختصارات أيقونة التطبيق تفتح الشاشة المطلوبة
  const go = new URLSearchParams(window.location.search).get('go')
  const [screen, setScreen] = useState<Screen>(go === 'add' || go === 'reports' ? go : 'home')
  const [filter, setFilter] = useState<'all' | 'late'>('all')
  const [selectedId, setSelectedId] = useState('')
  const [mode, setMode] = useState<Mode>('debt')
  const [amount, setAmount] = useState('')
  const [item, setItem] = useState('')
  const [addFor, setAddFor] = useState<string>('new')
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [message, setMessage] = useState('')
  const [toast, setToast] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const stats = useMemo(() => statsOf(ledger), [ledger])
  const items = useMemo(() => itemNames(ledger), [ledger])
  const selected = stats.find((s) => s.customer.id === selectedId)
  const owing = stats.filter((s) => s.balance > 0).sort((a, b) => b.balance - a.balance)
  const total = owing.reduce((s, x) => s + x.balance, 0)
  const lateCount = owing.filter((s) => s.late).length
  const norm = (v: string) => v.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '').trim().toLowerCase()
  const q = norm(query)
  // البحث يشمل كل العملاء، حتى من سدّد كل ما عليه
  const list = q ? stats.filter((s) => norm(s.customer.name).includes(q) || s.customer.phone.includes(q)) : filter === 'late' ? owing.filter((s) => s.late) : owing

  const flash = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(''), 2200)
  }

  const openAdd = (m: Mode, customerId: string | 'new') => {
    setMode(m); setAddFor(customerId); setAmount(''); setItem(''); setNewName(''); setNewPhone(''); setScreen('add')
  }

  const press = (key: string) => {
    if (key === 'del') return setAmount((a) => a.slice(0, -1))
    setAmount((a) => (a.length >= 9 ? a : (a + key).replace(/^0+(?=\d)/, '')))
  }

  const isNew = addFor === 'new'
  const canSave = Number(amount) > 0 && (!isNew || newName.trim().length > 0) && (isNew || !!addFor)

  const save = () => {
    if (!canSave) return
    const value = Number(amount)
    const id = record({
      customerId: isNew ? undefined : addFor,
      newName, newPhone,
      amount: mode === 'debt' ? value : -value,
      item: mode === 'debt' ? item : '',
    })
    setSelectedId(id)
    flash(mode === 'debt' ? 'تم تسجيل الدين' : 'تم تسجيل الدفعة')
    setScreen('customer')
  }

  const openRemind = () => {
    if (!selected) return
    setMessage(`السلام عليكم ${selected.customer.name}، تذكير ودّي بالمبلغ المتبقي في دفتر المحل: ${money(selected.balance)}. جزاك الله خيراً.`)
    setScreen('remind')
  }

  const exportBackup = () => {
    downloadFile(`daftari-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(ledger, null, 2), 'application/json')
    flash('تم حفظ النسخة الاحتياطية')
  }

  const importBackup = async (file: File | undefined) => {
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!isLedger(data)) throw new Error('bad')
      replaceAll(data)
      flash('تم استيراد البيانات')
    } catch {
      flash('الملف غير صالح')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const showNav = !fresh && screen === 'home' || screen === 'reports' || screen === 'more'

  return (
    <div className="phone" role="group" aria-label="نموذج تفاعلي لتطبيق دفتري">
      <div className="phone-notch" aria-hidden="true" />
      <div className="screen">
        {screen === 'home' && (
          <section className="page">
            <header className="home-head">
              <span className="muted">إجمالي ما لك عند الناس</span>
              <strong className="big">{money(total)}</strong>
              <div className="chips" role="tablist" aria-label="تصفية">
                <button role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>الكل ({owing.length})</button>
                <button role="tab" aria-selected={filter === 'late'} className={filter === 'late' ? 'chip on late' : 'chip'} onClick={() => setFilter('late')}>متأخر ({lateCount})</button>
                <button className="chip add" onClick={() => openAdd('debt', owing[0]?.customer.id ?? 'new')}><Plus size={16} aria-hidden="true" /> دين جديد</button>
              </div>
            </header>
            {stats.length > 0 && (
              <label className="search">
                <Search size={18} aria-hidden="true" />
                <input type="search" placeholder="ابحث باسم العميل أو رقمه" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="بحث عن عميل" />
              </label>
            )}
            <ul className="rows">
              {list.map((s) => (
                <li key={s.customer.id}>
                  <button className="row" onClick={() => { setSelectedId(s.customer.id); setScreen('customer') }}>
                    <span className={s.late ? 'avatar late' : 'avatar'} aria-hidden="true">{s.customer.name[0]}</span>
                    <span className="row-main">
                      <strong>{s.customer.name}</strong>
                      <span className="muted small">آخر حركة {whenLabel(s.last)}</span>
                    </span>
                    <span className="row-amount">
                      <strong className={s.late ? 'late-text' : ''}>{money(s.balance)}</strong>
                      {s.late && <span className="badge">متأخر</span>}
                    </span>
                  </button>
                </li>
              ))}
              {list.length === 0 && <li className="empty">{ledger.customers.length === 0 ? 'دفترك فارغ. اضغط «دين جديد» لتبدأ.' : q ? 'لا يوجد عميل بهذا الاسم' : 'لا يوجد أحد في هذه القائمة 🎉'}</li>}
            </ul>
          </section>
        )}

        {screen === 'customer' && selected && (
          <section className="page">
            <header className="bar">
              <button className="icon-btn" onClick={() => setScreen('home')} aria-label="رجوع"><ArrowRight size={22} /></button>
              <strong>{selected.customer.name}</strong>
              <button className="icon-btn push" aria-label="تعديل العميل" onClick={() => setEditC({ id: selected.customer.id, name: selected.customer.name, phone: selected.customer.phone })}><Pencil size={18} /></button>
            </header>
            <div className="balance-card">
              <span className="muted">المتبقي عليه</span>
              <strong className={selected.late ? 'big late-text' : 'big'}>{money(selected.balance)}</strong>
              {selected.late && <span className="badge">متأخر — آخر حركة {whenLabel(selected.last)}</span>}
            </div>
            <div className="actions">
              <button className="btn primary" onClick={() => openAdd('payment', selected.customer.id)}><Check size={18} aria-hidden="true" /> تسجيل دفعة</button>
              <button className="btn wa" onClick={openRemind} disabled={selected.balance <= 0}><MessageCircle size={18} aria-hidden="true" /> تذكير واتساب</button>
            </div>
            <button className="link" onClick={() => openAdd('debt', selected.customer.id)}>+ إضافة دين لهذا العميل</button>
            <h3 className="section-title">السجل</h3>
            <ul className="history">
              {selected.entries.map((e) => (
                <li key={e.id}>
                  <span className="history-main"><strong>{e.amount > 0 ? e.item || 'دين' : 'دفعة'}</strong><span className="muted small">{dateLabel(e.ts)}</span></span>
                  <strong className={e.amount > 0 ? 'debt' : 'paid'}>{e.amount > 0 ? '+' : '−'} {money(e.amount)}</strong>
                  <span className="history-actions">
                    <button className="icon-btn small-btn" aria-label="تعديل الحركة" onClick={() => setEditE({ id: e.id, amount: String(Math.abs(e.amount)), item: e.item, sign: Math.sign(e.amount) })}><Pencil size={16} /></button>
                    <button className="icon-btn small-btn" aria-label="حذف الحركة" onClick={() => setAsk({ title: 'حذف هذه الحركة؟', ok: 'حذف', run: () => { drop(e.id); flash('تم الحذف') } })}><Trash2 size={16} /></button>
                  </span>
                </li>
              ))}
              {selected.entries.length === 0 && <li className="empty">لا توجد حركات.</li>}
            </ul>
          </section>
        )}

        {screen === 'add' && (
          <section className="page">
            <header className="bar">
              <button className="icon-btn" onClick={() => setScreen(isNew || !selectedId ? 'home' : 'customer')} aria-label="رجوع"><ArrowRight size={22} /></button>
              <strong>{mode === 'debt' ? 'دين جديد' : 'تسجيل دفعة'}</strong>
            </header>
            <div className="chips scroll" role="radiogroup" aria-label="العميل">
              {stats.filter((s) => mode === 'debt' || s.balance > 0).map((s) => (
                <button key={s.customer.id} role="radio" aria-checked={addFor === s.customer.id} className={addFor === s.customer.id ? 'chip on' : 'chip'} onClick={() => setAddFor(s.customer.id)}>{s.customer.name}</button>
              ))}
              {mode === 'debt' && <button role="radio" aria-checked={isNew} className={isNew ? 'chip on' : 'chip'} onClick={() => setAddFor('new')}>+ عميل جديد</button>}
            </div>
            {isNew && (
              <div className="two">
                <input className="field" placeholder="اسم العميل" value={newName} onChange={(e) => setNewName(e.target.value)} aria-label="اسم العميل" />
                <input className="field" placeholder="الهاتف (اختياري)" inputMode="tel" dir="ltr" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} aria-label="رقم الهاتف" />
              </div>
            )}
            <div className="amount-display" aria-live="polite">
              <span className={mode === 'debt' ? 'amount debt' : 'amount paid'}>{amount ? Number(amount).toLocaleString('en-US') : '0'}</span>
              <span className="muted">ج.س</span>
            </div>
            {mode === 'debt' && (
              <>
                <input className="field" placeholder="السلعة (اختياري) — مثال: سكر" value={item} onChange={(e) => setItem(e.target.value)} aria-label="السلعة" />
                {items.length > 0 && (
                  <div className="chips scroll tiny" aria-label="سلع سابقة">
                    {items.slice(0, 8).map((n) => <button key={n} className={item === n ? 'chip on' : 'chip'} onClick={() => setItem(n)}>{n}</button>)}
                  </div>
                )}
              </>
            )}
            <div className="keypad" dir="ltr">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'].map((k) => (
                <button key={k} className="key" onClick={() => press(k)} aria-label={k === 'del' ? 'حذف' : k}>{k === 'del' ? <Delete size={22} /> : k}</button>
              ))}
            </div>
            <button className="btn primary block" onClick={save} disabled={!canSave}>
              <Check size={18} aria-hidden="true" /> حفظ
            </button>
          </section>
        )}

        {screen === 'remind' && selected && (
          <section className="page">
            <header className="bar">
              <button className="icon-btn" onClick={() => setScreen('customer')} aria-label="رجوع"><ArrowRight size={22} /></button>
              <strong>تذكير ودّي</strong>
            </header>
            <p className="muted">الرسالة جاهزة، عدّلها إن أردت ثم أرسلها عبر واتساب.</p>
            <label className="sr-only" htmlFor="msg">نص الرسالة</label>
            <textarea id="msg" className="field msg" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
            <input className="field" placeholder="رقم واتساب العميل (ليُرسل مباشرة)" inputMode="tel" dir="ltr" value={selected.customer.phone} onChange={(e) => updateCustomer(selected.customer.id, { phone: e.target.value })} aria-label="رقم واتساب العميل" />
            <a className="btn wa block" href={waLink(selected.customer.phone, message)} target="_blank" rel="noreferrer" onClick={() => flash('تم فتح واتساب')}>
              <MessageCircle size={18} aria-hidden="true" /> إرسال عبر واتساب
            </a>
          </section>
        )}

        {screen === 'reports' && <Reports ledger={ledger} stats={stats} onToast={flash} />}

        {screen === 'more' && (
          <section className="page">
            <header className="home-head">
              <span className="muted">المزيد</span>
              <strong className="big">إعدادات الدفتر</strong>
              <span className="muted small">بياناتك محفوظة على هذا الجهاز</span>
            </header>
            {!installed && (
              <div className="card-box">
                <h3 className="section-title">ثبّته كتطبيق</h3>
                {canInstall
                  ? <button className="btn primary block" onClick={install}><Smartphone size={18} aria-hidden="true" /> تثبيت على هاتفي</button>
                  : <p className="muted small">من قائمة المتصفح (⋮) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». على الآيفون: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</p>}
              </div>
            )}
            <div className="card-box">
              <h3 className="section-title">نسخة احتياطية</h3>
              <p className="muted small">احفظ نسخة من دفترك لتستعيدها إن غيّرت الهاتف أو مسحت بيانات المتصفح.</p>
              <div className="actions">
                <button className="btn ghost" onClick={exportBackup}><Download size={18} aria-hidden="true" /> تصدير</button>
                <button className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={18} aria-hidden="true" /> استيراد</button>
              </div>
              <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => importBackup(e.target.files?.[0])} aria-label="ملف النسخة الاحتياطية" />
            </div>
            <div className="card-box">
              <h3 className="section-title">المزامنة بين الهواتف</h3>
              {sync.code ? (
                <>
                  <p className="muted small">أدخل هذا الرمز في الهاتف الآخر. من يملكه يرى دفترك كاملاً، فلا تشاركه إلا مع من تثق به.</p>
                  <p className="code">{sync.code.match(/.{4}/g)?.join('-')}</p>
                  <p className="muted small" role="status">{sync.status || 'جارٍ الاتصال…'}</p>
                  <button className="btn ghost block" onClick={() => setAsk({ title: 'إيقاف المزامنة على هذا الهاتف؟ تأكد من حفظ الرمز.', ok: 'إيقاف', run: () => sync.connect('') })}>إيقاف المزامنة</button>
                </>
              ) : (
                <>
                  <p className="muted small">تحفظ نسخة من دفترك على الإنترنت، وتجعله واحداً على أكثر من هاتف.</p>
                  <div className="actions">
                    <button className="btn ghost" onClick={() => sync.connect(newCode())}>تفعيل</button>
                    <button className="btn ghost" onClick={() => setJoinCode('')}>لديّ رمز</button>
                  </div>
                </>
              )}
            </div>
            <div className="card-box">
              <h3 className="section-title">التأخر والعملة</h3>
              <label className="muted small" htmlFor="late">يُعد العميل متأخراً بعد</label>
              <select id="late" className="field" value={settings.lateDays} onChange={(e) => updateSettings({ lateDays: Number(e.target.value) })}>
                {[3, 7, 14, 21, 30, 45, 60, 90].map((d) => <option key={d} value={d}>{d} {d <= 10 ? 'أيام' : 'يوماً'}</option>)}
              </select>
              <label className="muted small" htmlFor="cur">العملة (تغيّر الرمز فقط ولا تحوّل المبالغ)</label>
              <select id="cur" className="field" value={settings.currency} onChange={(e) => updateSettings({ currency: e.target.value })}>
                {['ج.س', 'ج.م', 'ر.س', 'د.إ', 'ر.ق', '$'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="card-box">
              <h3 className="section-title">البيانات</h3>
              <div className="actions">
                <button className="btn ghost" onClick={() => setAsk({ title: sync.code ? 'سيُمسح الدفتر من كل الهواتف المتزامنة. متأكد؟' : 'سيتم مسح كل البيانات الحالية وبدء دفتر فارغ. متأكد؟', ok: 'مسح', run: () => { clearAll(); flash('دفتر فارغ جاهز'); setScreen('home') } })}>دفتر فارغ</button>
                {!sync.code && <button className="btn ghost" onClick={() => setAsk({ title: 'استبدال البيانات الحالية ببيانات تجريبية؟', ok: 'استبدال', run: () => { restoreDemo(); flash('تمت استعادة البيانات التجريبية') } })}>بيانات تجريبية</button>}
              </div>
            </div>
          </section>
        )}

        {fresh && (
          <section className="page welcome veil-page">
            <strong className="big">أهلاً بك في دفتري</strong>
            <p className="muted">كيف تريد أن تبدأ؟</p>
            <button className="btn primary block" onClick={() => { clearAll(); setScreen('home') }}>ابدأ بدفتر فارغ</button>
            <button className="btn ghost block" onClick={() => { restoreDemo(); setScreen('home') }}>جرّب ببيانات تجريبية</button>
            <button className="link" onClick={() => setJoinCode('')}>لديّ دفتر على هاتف آخر</button>
          </section>
        )}

        {ask && <Sheet title={ask.title} ok={ask.ok} danger onClose={() => setAsk(null)} onOk={() => { ask.run(); setAsk(null) }} />}

        {editC && (
          <Sheet title="تعديل العميل" ok="حفظ" disabled={!editC.name.trim()} onClose={() => setEditC(null)}
            onOk={() => { updateCustomer(editC.id, { name: editC.name.trim(), phone: editC.phone.trim() }); setEditC(null); flash('تم التعديل') }}>
            <input className="field" value={editC.name} onChange={(e) => setEditC({ ...editC, name: e.target.value })} aria-label="اسم العميل" />
            <input className="field" dir="ltr" inputMode="tel" placeholder="الهاتف" value={editC.phone} onChange={(e) => setEditC({ ...editC, phone: e.target.value })} aria-label="رقم الهاتف" />
            <button type="button" className="link" onClick={() => { const id = editC.id; setEditC(null); setAsk({ title: `حذف ${editC.name} وكل حركاته؟`, ok: 'حذف العميل', run: () => { drop(id); setScreen('home'); flash('تم حذف العميل') } }) }}>حذف العميل</button>
          </Sheet>
        )}

        {editE && (
          <Sheet title={editE.sign > 0 ? 'تعديل الدين' : 'تعديل الدفعة'} ok="حفظ" disabled={!(Number(editE.amount) > 0)} onClose={() => setEditE(null)}
            onOk={() => { updateEntry(editE.id, { amount: editE.sign * Number(editE.amount), item: editE.item.trim() }); setEditE(null); flash('تم التعديل') }}>
            <input className="field" dir="ltr" inputMode="numeric" value={editE.amount} onChange={(e) => setEditE({ ...editE, amount: toDigits(e.target.value) })} aria-label="المبلغ" />
            {editE.sign > 0 && <input className="field" placeholder="السلعة" value={editE.item} onChange={(e) => setEditE({ ...editE, item: e.target.value })} aria-label="السلعة" />}
          </Sheet>
        )}

        {joinCode !== null && (
          <Sheet title="ربط بدفتر موجود" ok="ربط" disabled={!/^[a-z2-9]{24}$/.test(cleanCode(joinCode))} onClose={() => setJoinCode(null)}
            onOk={() => { sync.connect(cleanCode(joinCode)); setJoinCode(null); setScreen('more'); if (fresh) applyRemote({ customers: [], entries: [] }) }}>
            <p className="muted small">إن كان في هذا الهاتف بيانات فستُدمج مع الدفتر الآخر.</p>
            <input className="field" dir="ltr" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx-xxxx" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} aria-label="رمز المزامنة" />
          </Sheet>
        )}

        {toast && <div className="toast" role="status">{toast}</div>}
      </div>

      {showNav && (
        <nav className="tabs" aria-label="التنقل">
          <button className={screen === 'home' ? 'tab on' : 'tab'} onClick={() => setScreen('home')}><BookOpen size={22} aria-hidden="true" />الدفتر</button>
          <button className={screen === 'reports' ? 'tab on' : 'tab'} onClick={() => setScreen('reports')}><BarChart3 size={22} aria-hidden="true" />التقارير</button>
          <button className={screen === 'more' ? 'tab on' : 'tab'} onClick={() => setScreen('more')}><MoreHorizontal size={22} aria-hidden="true" />المزيد</button>
        </nav>
      )}
    </div>
  )
}
