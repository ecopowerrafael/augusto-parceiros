-- Atualização da Migration 041
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Existing password hashes and unique CPF/email indexes remain in place.
ALTER TABLE `u891593158_despachante`.`users` MODIFY COLUMN password_hash VARCHAR(255) NULL;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`google_identities` (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  google_sub VARBINARY(255) NOT NULL,
  linked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_google_sub (google_sub),
  CONSTRAINT fk_google_user FOREIGN KEY (user_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`google_auth_challenges` (
  challenge_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  expires_at DATETIME NOT NULL,
  KEY idx_google_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '041_google_auth.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name='041_google_auth.sql')
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name='users'
    AND ((column_name='password_hash' AND column_type='varchar(255)') OR (column_name='cpf' AND column_type='varchar(14)') OR (column_name='whatsapp' AND column_type='varchar(30)'))
    AND is_nullable='YES')=3
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name='users' AND index_name='uq_users_cpf')=1
  AND EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name='users' AND index_name='uq_users_cpf' AND column_name='cpf' AND non_unique=0 AND sub_part IS NULL)
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name IN ('google_identities','google_auth_challenges') AND engine='InnoDB' AND table_collation='utf8mb4_unicode_ci')=2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name IN ('google_identities','google_auth_challenges'))=5
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND is_nullable='NO'
    AND ((table_name='google_identities' AND ((column_name='user_id' AND column_type='char(36)' AND collation_name='utf8mb4_unicode_ci')
      OR (column_name='google_sub' AND column_type='varbinary(255)')
      OR (column_name='linked_at' AND column_type='datetime' AND LOWER(column_default) IN ('current_timestamp','current_timestamp()'))))
    OR (table_name='google_auth_challenges' AND ((column_name='challenge_hash' AND column_type='char(64)' AND collation_name='ascii_bin')
      OR (column_name='expires_at' AND column_type='datetime')))))=5
  AND (SELECT COUNT(*) FROM (
    SELECT table_name,index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index) AS cols
    FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name IN ('google_identities','google_auth_challenges')
    GROUP BY table_name,index_name,non_unique HAVING COUNT(sub_part)=0
  ) indexes_041 WHERE
    (table_name='google_identities' AND non_unique=0 AND ((index_name='PRIMARY' AND cols='user_id') OR (index_name='uq_google_sub' AND cols='google_sub')))
    OR (table_name='google_auth_challenges' AND ((index_name='PRIMARY' AND cols='challenge_hash' AND non_unique=0) OR (index_name='idx_google_expiry' AND cols='expires_at' AND non_unique=1))))=4
  AND EXISTS (SELECT 1 FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r
    ON r.constraint_schema=k.constraint_schema AND r.constraint_name=k.constraint_name AND r.table_name=k.table_name
    WHERE k.table_schema = 'u891593158_despachante' AND k.table_name='google_identities' AND k.column_name='user_id' AND k.referenced_table_schema = 'u891593158_despachante'
    AND k.referenced_table_name='users' AND k.referenced_column_name='id' AND r.delete_rule='CASCADE');
