module.exports = async function adminSeed(prisma) {
  await prisma.admin.createMany({
    data: [
      {
        fullname: "Super Admin",
        username: "admin",
        password: "123456",
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
  });
};
