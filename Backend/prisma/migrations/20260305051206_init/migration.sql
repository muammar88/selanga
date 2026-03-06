-- CreateTable
CREATE TABLE "TabAdmin" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "icon" TEXT,
    "path" TEXT,
    "desc" TEXT,

    CONSTRAINT "TabAdmin_pkey" PRIMARY KEY ("id")
);
