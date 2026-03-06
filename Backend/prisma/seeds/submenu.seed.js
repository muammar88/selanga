module.exports = async function submenuSeed(prisma) {
  const masterMenu = await prisma.menu.findFirst({
    where: { name: "Master Data" },
  });

  await prisma.submenu.createMany({
    data: [
      {
        menu_id: masterMenu.id,
        name: "User",
        path: "/master/user",
        icon: "user",
        tab: "master",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: masterMenu.id,
        name: "Role",
        path: "/master/role",
        icon: "shield",
        tab: "master",
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
  });
};
