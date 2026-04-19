-- AlterTable
ALTER TABLE "expenses" ADD COLUMN "person" TEXT;
ALTER TABLE "expenses" ADD COLUMN "installment" TEXT;
ALTER TABLE "expenses" ADD COLUMN "source_sheet" TEXT;
ALTER TABLE "expenses" ADD COLUMN "source_row" INTEGER;
ALTER TABLE "expenses" ADD COLUMN "source_column" TEXT;
ALTER TABLE "expenses" ADD COLUMN "import_key" TEXT;
ALTER TABLE "expenses" ADD COLUMN "imported_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "wedding_guests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "side" TEXT,
    "status" TEXT,
    "source_sheet" TEXT,
    "source_row" INTEGER,
    "import_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wedding_guests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wedding_tasks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "planned_amount" DECIMAL(12,2),
    "due_date" TIMESTAMP(3),
    "notes" TEXT,
    "source_sheet" TEXT,
    "source_row" INTEGER,
    "import_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wedding_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "spreadsheet_notes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "value" DECIMAL(12,2),
    "note" TEXT,
    "source_sheet" TEXT,
    "source_row" INTEGER,
    "source_column" TEXT,
    "import_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "spreadsheet_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "expenses_import_key_key" ON "expenses"("import_key");

-- CreateIndex
CREATE INDEX "expenses_user_id_source_sheet_idx" ON "expenses"("user_id", "source_sheet");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_guests_import_key_key" ON "wedding_guests"("import_key");

-- CreateIndex
CREATE INDEX "wedding_guests_user_id_idx" ON "wedding_guests"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_tasks_import_key_key" ON "wedding_tasks"("import_key");

-- CreateIndex
CREATE INDEX "wedding_tasks_user_id_idx" ON "wedding_tasks"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "spreadsheet_notes_import_key_key" ON "spreadsheet_notes"("import_key");

-- CreateIndex
CREATE INDEX "spreadsheet_notes_user_id_idx" ON "spreadsheet_notes"("user_id");

-- AddForeignKey
ALTER TABLE "wedding_guests" ADD CONSTRAINT "wedding_guests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wedding_tasks" ADD CONSTRAINT "wedding_tasks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "spreadsheet_notes" ADD CONSTRAINT "spreadsheet_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
