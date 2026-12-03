import { useEffect, useState } from 'react'
import { FastForward, Minus, Plus, CalendarCheck } from 'lucide-react'
import Modal from './Modal'
import type { Transaction } from '@/types'
import { fmtBRL, MONTHS_FULL } from '@/lib/utils'
import { addMonths } from '@/lib/billing'
import { Callout } from '@/components/ui'

interface Props {
  open: boolean
  onClose: () => void
  item: Transaction | null
  /** Maior parcela deste grupo que já está no mês exibido */
  currentMax: number
  onConfirm: (item: Transaction, count: number) => Promise<void>
}

export default function AnticipateModal({ open, onClose, item, currentMax, onConfirm }: Props) {
  const [count, setCount] = useState(1)
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (open) { setCount(1); setSaving(false) } }, [open])

  if (!item) return null
  const tot = Number(item.installment.split('/')[1]) || 1
  const cur = Math.max(currentMax, Number(item.installment.split('/')[0]) || 1)
  const remaining = tot - cur
  const k = Math.min(Math.max(1, count), Math.max(1, remaining))

  const from = cur + 1, to = cur + k
  const next = to < tot ? addMonths(item.month, item.year, 1) : null
  const last = to < tot ? addMonths(item.month, item.year, tot - to) : null
  const fmtM = (m: { month: number; year: number }) => `${MONTHS_FULL[m.month - 1]}/${m.year}`

  const confirm = async () => {
    setSaving(true)
    try {
      await onConfirm(item, k)
      onClose()
    } catch {
      setSaving(false)
    }
  }

  return (
    <Modal id="modal-anticipate" open={open} onClose={onClose} title="Antecipar parcelas">
      <div className="list" style={{ padding: '14px 16px', marginBottom: 16 }}>
        <div style={{ fontWeight: 650, fontSize: 17 }}>{item.description}</div>
        <div className="row-sub num" style={{ marginTop: 2 }}>
          {cur} de {tot} pagas em {MONTHS_FULL[item.month - 1]} · {fmtBRL(item.amount)} cada
        </div>
      </div>

      {remaining <= 0 ? (
        <Callout tone="tint" icon={<CalendarCheck size={16} />}>Todas as parcelas já estão neste mês. Nada para antecipar.</Callout>
      ) : (
        <>
          <label className="form-label">Quantas parcelas pagar agora, além da {cur}/{tot}?</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <button className="icon-btn" onClick={() => setCount(c => Math.max(1, c - 1))} disabled={k <= 1} aria-label="Menos"><Minus size={18} /></button>
            <div className="num" style={{ flex: 1, textAlign: 'center', fontSize: 30, fontWeight: 750 }}>{k}</div>
            <button className="icon-btn" onClick={() => setCount(c => Math.min(remaining, c + 1))} disabled={k >= remaining} aria-label="Mais"><Plus size={18} /></button>
          </div>
          <div className="chips wrap" style={{ justifyContent: 'center', marginBottom: 14 }}>
            {[1, 2, 3].filter(n => n < remaining).map(n => (
              <button key={n} className={`chip${k === n ? ' active' : ''}`} onClick={() => setCount(n)}>{n} parcela{n > 1 ? 's' : ''}</button>
            ))}
            <button className={`chip${k === remaining ? ' active' : ''}`} onClick={() => setCount(remaining)}>Quitar tudo ({remaining})</button>
          </div>

          <Callout tone="tint" icon={<FastForward size={16} />}>
            <strong>{from === to ? `Parcela ${from}/${tot}` : `Parcelas ${from} a ${to} de ${tot}`}</strong> {from === to ? 'entra' : 'entram'} em {MONTHS_FULL[item.month - 1]}
            {' '}(+{fmtBRL(item.amount * k)} neste mês).
            {next && last
              ? <> {fmtM(next)} recebe a <strong>{to + 1}/{tot}</strong> e a última parcela fica em <strong>{fmtM(last)}</strong>.</>
              : <> Compra quitada: não sobra nenhuma parcela para os próximos meses.</>}
          </Callout>

          <button className="btn btn-primary" onClick={confirm} disabled={saving}>
            {saving ? 'Antecipando…' : k === remaining ? 'Quitar parcelamento' : `Antecipar ${k} parcela${k > 1 ? 's' : ''}`}
          </button>
        </>
      )}
    </Modal>
  )
}
