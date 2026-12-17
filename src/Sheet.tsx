import { useEffect, type ReactNode } from 'react'

/** نافذة سفلية بتنسيق التطبيق، تحل محل رسائل المتصفح */
export default function Sheet({ title, ok, danger, disabled, onOk, onClose, children }: {
  title: string; ok: string; danger?: boolean; disabled?: boolean; onOk: () => void; onClose: () => void; children?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="veil" onClick={onClose}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (!disabled) onOk() }}>
        <strong>{title}</strong>
        {children}
        <div className="actions">
          <button type="submit" className={danger ? 'btn danger' : 'btn primary'} disabled={disabled}>{ok}</button>
          <button type="button" className="btn ghost" onClick={onClose} autoFocus={danger}>إلغاء</button>
        </div>
      </form>
    </div>
  )
}
