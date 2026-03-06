const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const adminSeed = require("./seeds/admin.seed");
const menuSeed = require("./seeds/menu.seed");
const submenuSeed = require("./seeds/submenu.seed");
const jabatanDefaultSeed = require("./seeds/jabatanDefault.seed");
const workDaySeed = require("./seeds/workDay.seed");

async function main() {
  console.log("Seeding Admin...");
  await adminSeed(prisma);

  console.log("Seeding Menu...");
  await menuSeed(prisma);

  console.log("Seeding Submenu...");
  await submenuSeed(prisma);

  console.log("Seeding Jabatan Default...");
  await jabatanDefaultSeed(prisma);

  console.log("Seeding Work Day...");
  await workDaySeed(prisma);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
