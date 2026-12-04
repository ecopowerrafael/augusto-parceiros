export const MOTOR_REGISTRATION_REDIRECT_KEY = 'doc_motor_motor_registration_redirect'

export type MotorRegistrationRedirect = {
  plate?: string
  category?: string
  state?: string
  fuel?: string
  intendedFuel?: string
}

export function saveMotorRegistrationRedirect(context: MotorRegistrationRedirect) {
  sessionStorage.setItem(MOTOR_REGISTRATION_REDIRECT_KEY, JSON.stringify(context))
}

export function consumeMotorRegistrationRedirect(): MotorRegistrationRedirect | null {
  const raw = sessionStorage.getItem(MOTOR_REGISTRATION_REDIRECT_KEY)
  if (!raw) return null
  sessionStorage.removeItem(MOTOR_REGISTRATION_REDIRECT_KEY)
  try { return JSON.parse(raw) as MotorRegistrationRedirect } catch { return null }
}
