import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { api } from '../auth/api'
import { formatCpfCnpj, formatPhone } from '../formats'
import { Button, FieldInput, FieldSelect, Toast } from '../components/ui/DesignSystem'

type WithdrawalRequestModalProps = {
  open: boolean
  onClose: () => void
  onRequested: () => void
  submitPath: string
  availableCents: number
}

const money = (cents: number) => (Number(cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const pixKeyOptions = [['CPF', 'CPF'], ['CNPJ', 'CNPJ'], ['EMAIL', 'E-mail'], ['PHONE', 'Telefone celular'], ['RANDOM', 'Chave aleatória']] as const
const digits = (value: string) => value.replace(/\D/g, '')
const validCpf = (value: string) => { const raw = digits(value); if (raw.length !== 11 || /^(\d)\1+$/.test(raw)) return false; const check = (length: number) => { let sum = 0; for (let index = 0; index < length; index += 1) sum += Number(raw[index]) * (length + 1 - index); const digit = (sum * 10) % 11; return digit === 10 ? 0 : digit }; return check(9) === Number(raw[9]) && check(10) === Number(raw[10]) }
const validCnpj = (value: string) => { const raw = digits(value); if (raw.length !== 14 || /^(\d)\1+$/.test(raw)) return false; const check = (length: number) => { let factor = length - 7; let sum = 0; for (let index = 0; index < length; index += 1) { sum += Number(raw[index]) * factor; factor = factor === 2 ? 9 : factor - 1 } const digit = 11 - (sum % 11); return digit >= 10 ? 0 : digit }; return check(12) === Number(raw[12]) && check(13) === Number(raw[13]) }
const validPixKey = (type: string, value: string) => { const raw = value.trim(); if (type === 'CPF') return validCpf(raw); if (type === 'CNPJ') return validCnpj(raw); if (type === 'EMAIL') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw); if (type === 'PHONE') return /^(?:55)?[1-9]\d{10}$/.test(digits(raw)); if (type === 'RANDOM') return /^(?:[a-f0-9]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(raw.replace(/\s/g, '')); return false }

export function WithdrawalRequestModal({ open, onClose, onRequested, submitPath, availableCents }: WithdrawalRequestModalProps) {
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
    if (!pixKeyType || !validPixKey(pixKeyType, pixKey) || !Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > spendable || !beneficiaryName.trim()) {
      setFailed(true)
      setMessage('Informe um valor dentro do saldo disponível e uma chave Pix válida para o tipo selecionado.')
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
      {submitted ? <>
        <Toast tone="success">{message}</Toast>
        <Button type="button" onClick={onClose}>Fechar</Button>
      </> : <form className="withdrawal-modal-form" onSubmit={(event) => void submit(event)}>
        <FieldInput label="Valor do saque (R$)" name="amount" type="text" inputMode="decimal" placeholder="R$ 0,00" value={amount} onChange={(event) => setAmount(event.target.value)} max={spendable / 100} required disabled={busy || spendable <= 0} />
        <FieldSelect label="Tipo de chave Pix" name="pixKeyType" value={pixKeyType} onChange={(event) => { setPixKeyType(event.target.value); setPixKey('') }} required disabled={busy || spendable <= 0}><option value="">Selecione</option>{pixKeyOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</FieldSelect>
        <FieldInput label="Chave Pix" name="pixKey" value={pixKey} onChange={(event) => { const value = event.target.value; setPixKey(pixKeyType === 'CPF' || pixKeyType === 'CNPJ' ? formatCpfCnpj(value) : pixKeyType === 'PHONE' ? formatPhone(value) : value) }} maxLength={pixKeyType === 'CPF' ? 14 : pixKeyType === 'CNPJ' ? 18 : pixKeyType === 'PHONE' ? 15 : 180} type={pixKeyType === 'EMAIL' ? 'email' : 'text'} inputMode={pixKeyType === 'CPF' || pixKeyType === 'CNPJ' || pixKeyType === 'PHONE' ? 'numeric' : undefined} required disabled={busy || spendable <= 0} />
        <FieldInput label="Nome do beneficiário" name="beneficiary" value={beneficiaryName} onChange={(event) => setBeneficiaryName(event.target.value)} maxLength={180} required disabled={busy || spendable <= 0} />
        {message && <Toast tone={failed ? 'error' : 'info'}>{message}</Toast>}
        <Button type="submit" disabled={busy || spendable <= 0}>{busy ? 'Enviando…' : 'Confirmar solicitação'}</Button>
      </form>}
    </section>
  </div>
}
