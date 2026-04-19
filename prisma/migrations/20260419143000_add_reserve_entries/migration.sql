CREATE TABLE "reserve_entries" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "person" TEXT,
    "installment" TEXT,
    "source_sheet" TEXT,
    "source_row" INTEGER,
    "source_column" TEXT,
    "import_key" TEXT,
    "imported_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reserve_entries_pkey" PRIMARY KEY ("id")
);

INSERT INTO "reserve_entries" (
    "id",
    "user_id",
    "title",
    "amount",
    "date",
    "notes",
    "person",
    "installment",
    "source_sheet",
    "source_row",
    "source_column",
    "import_key",
    "imported_at",
    "created_at",
    "updated_at"
)
SELECT
    e."id",
    e."user_id",
    e."title",
    e."amount",
    e."date",
    e."notes",
    e."person",
    e."installment",
    e."source_sheet",
    e."source_row",
    e."source_column",
    e."import_key",
    e."imported_at",
    e."created_at",
    e."updated_at"
FROM "expenses" e
LEFT JOIN "categories" c ON c."id" = e."category_id"
WHERE e."type" = 'EXPENSE'
  AND (
    LOWER(e."title") LIKE 'reserva%'
    OR LOWER(c."name") = 'reserva'
  );

DELETE FROM "expenses" e
USING "categories" c
WHERE e."category_id" = c."id"
  AND e."type" = 'EXPENSE'
  AND LOWER(c."name") = 'reserva';

DELETE FROM "expenses"
WHERE "type" = 'EXPENSE'
  AND LOWER("title") LIKE 'reserva%';

DELETE FROM "categories" c
WHERE LOWER(c."name") = 'reserva'
  AND NOT EXISTS (
    SELECT 1
    FROM "expenses" e
    WHERE e."category_id" = c."id"
  );

CREATE UNIQUE INDEX "reserve_entries_import_key_key" ON "reserve_entries"("import_key");
CREATE INDEX "reserve_entries_user_id_date_idx" ON "reserve_entries"("user_id", "date");
CREATE INDEX "reserve_entries_user_id_source_sheet_idx" ON "reserve_entries"("user_id", "source_sheet");

ALTER TABLE "reserve_entries" ADD CONSTRAINT "reserve_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
