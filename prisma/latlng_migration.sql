-- Migration: latlng Int[] -> Float[] (lossless widening cast)
-- Run once against the live database, e.g.:
--   npx prisma db execute --file prisma/latlng_migration.sql --schema prisma/schema.prisma
-- The backup table can be dropped after verifying the app:
--   DROP TABLE "Property_backup_20260705";

CREATE TABLE IF NOT EXISTS "Property_backup_20260705" AS TABLE "Property";

ALTER TABLE "Property"
	ALTER COLUMN "latlng" TYPE double precision[]
	USING "latlng"::double precision[];
