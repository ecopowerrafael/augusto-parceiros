-- A recuperação 022 não pode restaurar números antigos sem uma cópia externa do banco.
-- Preserve o backup e o relatório da Migration 021 antes de qualquer rollback.
SELECT 'ROLLBACK_REQUIRES_REVIEWED_BACKUP' AS rollback_status;
