declare module 'canvas-confetti' {
  type ConfettiOptions = {
    particleCount?: number
    spread?: number
    startVelocity?: number
    scalar?: number
    origin?: { x?: number; y?: number }
    colors?: string[]
  }

  const confetti: (options?: ConfettiOptions) => Promise<unknown> | void
  export default confetti
}
