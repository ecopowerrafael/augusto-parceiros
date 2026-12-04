import { useEffect } from 'react'

export type SuccessCelebrationProps = { eventKey?: string; enabled?: boolean }

export function useSuccessCelebration(eventKey?: string, enabled = true) {
  useEffect(() => {
    if (!enabled || !eventKey || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const storageKey = `doc_motor_success_celebration:${eventKey}`
    if (sessionStorage.getItem(storageKey)) return
    sessionStorage.setItem(storageKey, '1')
    let cancelled = false
    let timer: number | undefined
    void import('canvas-confetti').then(({ default: confetti }) => {
      if (cancelled) return
      const startedAt = Date.now()
      const fire = () => {
        if (cancelled || Date.now() - startedAt > 2600) return
        void confetti({ particleCount: 28, spread: 78, startVelocity: 28, scalar: .85, origin: { x: .2, y: .72 }, colors: ['#1942E8', '#56CCF2', '#16A34A', '#F8FAFC'] })
        void confetti({ particleCount: 28, spread: 78, startVelocity: 28, scalar: .85, origin: { x: .8, y: .72 }, colors: ['#1942E8', '#56CCF2', '#16A34A', '#F8FAFC'] })
        timer = window.setTimeout(fire, 420)
      }
      fire()
    }).catch(() => undefined)
    return () => { cancelled = true; if (timer) window.clearTimeout(timer) }
  }, [enabled, eventKey])
}

export function SuccessCelebration({ eventKey, enabled = true }: SuccessCelebrationProps) {
  useSuccessCelebration(eventKey, enabled)
  return null
}
