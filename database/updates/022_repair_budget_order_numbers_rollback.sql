-- Rollback da recuperação 022
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- A recuperação 022 não pode restaurar números antigos sem uma cópia externa do banco.
-- Preserve o backup e o relatório da Migration 021 antes de qualquer rollback.
SELECT 'ROLLBACK_REQUIRES_REVIEWED_BACKUP' AS rollback_status;
