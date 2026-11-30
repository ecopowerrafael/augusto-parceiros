import { describe, expect, it } from 'vitest'
import { reminderStageForDueDate, runDocumentReminderMaintenance } from './order-document-maintenance.js'

describe('lembretes documentais', () => {
  const now = new Date('2026-12-01T12:00:00Z')
  it('classifica janelas de 15, 7 e 1 dia', () => {
    expect(reminderStageForDueDate({ now, dueAt: '2026-12-16T12:00:00Z' })).toBe('15_DAYS')
    expect(reminderStageForDueDate({ now, dueAt: '2026-12-08T12:00:00Z' })).toBe('7_DAYS')
    expect(reminderStageForDueDate({ now, dueAt: '2026-12-02T12:00:00Z' })).toBe('1_DAY')
  })
  it('não cria lembrete fora da janela', () => {
    expect(reminderStageForDueDate({ now, dueAt: '2026-12-20T12:00:00Z' })).toBeNull()
  })
  it('não tenta consultar conteúdo quando a Migration 019 não está instalada', async () => {
    const calls = []; const pool = { execute: async (sql) => { calls.push(sql); return [[{ present: 0 }]] } }
    await expect(runDocumentReminderMaintenance(pool, { now })).resolves.toMatchObject({ status: 'DOCUMENT_MAINTENANCE_NOT_INSTALLED', remindersCreated: 0 })
    expect(calls).toHaveLength(1)
  })
})
