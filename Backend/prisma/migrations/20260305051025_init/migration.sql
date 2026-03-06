-- CreateTable
CREATE TABLE "MenuAdmin" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "path" TEXT,
    "icon" TEXT,
    "tab" TEXT,

    CONSTRAINT "MenuAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmenuAdmin" (
    "id" SERIAL NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "name" TEXT,
    "path" TEXT,
    "icon" TEXT,
    "tab" TEXT,

    CONSTRAINT "SubmenuAdmin_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SubmenuAdmin" ADD CONSTRAINT "SubmenuAdmin_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "MenuAdmin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
