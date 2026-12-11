-- Migration 037 — identificador curto persistente para indicações de representantes.
-- Importação manual pelo phpMyAdmin; não executar pelo agente.

ALTER TABLE representative_profiles
  ADD COLUMN IF NOT EXISTS public_referral_number INT UNSIGNED NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_representative_public_referral_number
  ON representative_profiles (public_referral_number);

CREATE TABLE IF NOT EXISTS representative_referral_sequences (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number INT UNSIGNED NOT NULL DEFAULT 1001,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO representative_referral_sequences (id, next_number)
VALUES (1, 1001)
ON DUPLICATE KEY UPDATE id = id;

START TRANSACTION;
UPDATE representative_referral_sequences
SET next_number = GREATEST(next_number, COALESCE((SELECT MAX(public_referral_number) + 1 FROM representative_profiles), 1001)),
    updated_at = UTC_TIMESTAMP()
WHERE id = 1;
SET @representative_short_referral_start = (SELECT next_number FROM representative_referral_sequences WHERE id = 1 FOR UPDATE);
DROP TEMPORARY TABLE IF EXISTS representative_referral_backfill;
CREATE TEMPORARY TABLE representative_referral_backfill (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  public_referral_number INT UNSIGNED NOT NULL UNIQUE
) ENGINE=InnoDB;
INSERT INTO representative_referral_backfill (user_id, public_referral_number)
SELECT user_id,
       @representative_short_referral_start + ROW_NUMBER() OVER (ORDER BY created_at, user_id) - 1
FROM representative_profiles
WHERE public_referral_number IS NULL;
UPDATE representative_profiles p
JOIN representative_referral_backfill b ON b.user_id = p.user_id
SET p.public_referral_number = b.public_referral_number
WHERE p.public_referral_number IS NULL;
UPDATE representative_referral_sequences
SET next_number = next_number + (SELECT COUNT(*) FROM representative_referral_backfill),
    updated_at = UTC_TIMESTAMP()
WHERE id = 1;

COMMIT;
DROP TEMPORARY TABLE IF EXISTS representative_referral_backfill;
INSERT INTO schema_migrations (name)
SELECT '037_representative_short_referrals.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '037_representative_short_referrals.sql')
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'representative_profiles' AND column_name = 'public_referral_number') = 1
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'representative_referral_sequences') = 1
  AND (SELECT COUNT(*) FROM representative_profiles WHERE public_referral_number IS NULL) = 0;
