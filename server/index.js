/* global console */
import app from './app.js'
import { config } from './config.js'
import { diagnoseDatabase } from './database.js'
import { runCommercialMaintenance } from './commercial-maintenance.js'
import { getDatabasePool } from './database.js'
import { runDocumentReminderMaintenance } from './order-document-maintenance.js'

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Doc Motor listening on port ${config.port} (${config.appEnv})`)
  void diagnoseDatabase()
  void runCommercialMaintenance().then((result) => console.log(JSON.stringify({ event: 'commercial_maintenance_completed', result: { status: result.status, legacy: result.legacy?.updatedCodes || [], otherModifications: result.otherModifications?.status || null } }))).catch((error) => console.error(JSON.stringify({ event: 'commercial_maintenance_failed', code: error.code || 'UNKNOWN', errno: error.errno || null, sqlState: error.sqlState || null })))
  const pool = getDatabasePool()
  if (pool) void runDocumentReminderMaintenance(pool).then((result) => console.log(JSON.stringify({ event: 'document_reminder_maintenance_completed', result }))).catch((error) => console.error(JSON.stringify({ event: 'document_reminder_maintenance_failed', code: error.code || 'UNKNOWN', errno: error.errno || null, sqlState: error.sqlState || null })))
})
