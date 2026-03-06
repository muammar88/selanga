-- AlterTable
ALTER TABLE "Menu" ALTER COLUMN "tab" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Submenu" ALTER COLUMN "tab" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Tab" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "icon" TEXT,
    "path" TEXT,
    "desc" TEXT,

    CONSTRAINT "Tab_pkey" PRIMARY KEY ("id")
);
