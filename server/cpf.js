export function cpfDigits(value) {
  return String(value ?? '').replace(/\D/g, '')
}

export function isValidCpf(value) {
  const cpf = cpfDigits(value)
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false
  const checkDigit = (length) => {
    let sum = 0
    for (let index = 0; index < length; index += 1) sum += Number(cpf[index]) * (length + 1 - index)
    const digit = (sum * 10) % 11
    return digit === 10 ? 0 : digit
  }
  return checkDigit(9) === Number(cpf[9]) && checkDigit(10) === Number(cpf[10])
}

export function formatCpf(value) {
  const cpf = cpfDigits(value)
  if (cpf.length !== 11) return String(value ?? '').trim()
  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`
}
