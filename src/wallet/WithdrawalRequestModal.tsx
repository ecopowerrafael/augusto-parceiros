import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { api } from '../auth/api'
import { Button, FieldInput, Toast } from '../components/ui/DesignSystem'

type WithdrawalRequestModalProps = {
  open: boolean
  onClose: () => void
  onRequested: () => void
  submitPath: string
  availableCents: number
  environment: string
}

const money = (cents: number) => (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function WithdrawalRequestModal({ open, onClose, onRequested, submitPath, availableCents, environment }: WithdrawalRequestModalProps) {
  const [amount, setAmount] = useState('')
  const [pixKeyType, setPixKeyType] = useState('')
  const [pixKey, setPixKey] = useState('')
  const [beneficiaryName, setBeneficiaryName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose() }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [busy, onClose, open])

  useEffect(() => {
    if (!open) {
      setAmount('')
      setPixKeyType('')
      setPixKey('')
      setBeneficiaryName('')
      setBusy(false)
      setMessage('')
      setFailed(false)
      setSubmitted(false)
    }
  }, [open])

  if (!open) return null

  const spendable = Math.max(0, Number(availableCents || 0))
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy || submitted || spendable <= 0) return
    const amountCents = Math.round(Number(amount.replace(',', '.')) * 100)
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > spendable || !pixKey.trim() || !beneficiaryName.trim()) {
      setFailed(true)
      setMessage('Informe um valor dentro do saldo disponível e os dados de recebimento.')
      return
    }
    setBusy(true)
    setMessage('')
    setFailed(false)
    try {
      await api(submitPath, { method: 'POST', body: JSON.stringify({ amountCents, pixKey: pixKey.trim(), pixKeyType: pixKeyType.trim() || undefined, beneficiaryName: beneficiaryName.trim() }) })
      setSubmitted(true)
      setMessage('Saque solicitado. A administração analisará e realizará o pagamento manualmente.')
      onRequested()
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof Error ? error.message : 'Não foi possível solicitar o saque.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="withdrawal-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
    <section className="withdrawal-modal" role="dialog" aria-modal="true" aria-labelledby="withdrawal-modal-title">
      <button className="withdrawal-modal-close" type="button" aria-label="Fechar solicitação de saque" onClick={onClose} disabled={busy}><X size={20} aria-hidden="true" /></button>
      <span className="dm-eyebrow">CARTEIRA</span>
      <h2 id="withdrawal-modal-title">Solicitar saque</h2>
      <p className="withdrawal-modal-balance">Saldo disponível: <strong>{money(spendable)}</strong></p>
      {environment && <small className="withdrawal-modal-environment">Origem financeira: {environment}</small>}
      {submitted ? <>
        <Toast tone="success">{message}</Toast>
        <Button type="button" onClick={onClose}>Fechar</Button>
      </> : <form className="withdrawal-modal-form" onSubmit={(event) => void submit(event)}>
        <FieldInput label="Valor do saque (R$)" name="amount" type="text" inputMode="decimal" placeholder="R$ 0,00" value={amount} onChange={(event) => setAmount(event.target.value)} max={spendable / 100} required disabled={busy || spendable <= 0} />
        <FieldInput label="Tipo de chave Pix" name="pixKeyType" placeholder="CPF, e-mail, telefone ou aleatória" value={pixKeyType} onChange={(event) => setPixKeyType(event.target.value)} disabled={busy || spendable <= 0} />
        <FieldInput label="Chave Pix" name="pixKey" value={pixKey} onChange={(event) => setPixKey(event.target.value)} maxLength={180} required disabled={busy || spendable <= 0} />
        <FieldInput label="Nome do beneficiário" name="beneficiary" value={beneficiaryName} onChange={(event) => setBeneficiaryName(event.target.value)} maxLength={180} required disabled={busy || spendable <= 0} />
        {message && <Toast tone={failed ? 'error' : 'info'}>{message}</Toast>}
        <Button type="submit" disabled={busy || spendable <= 0}>{busy ? 'Enviando…' : 'Confirmar solicitação'}</Button>
      </form>}
    </section>
  </div>
}
