module.exports = async function workDaySeed(prisma) {
  await prisma.workDay.createMany({
    data: [
      {
        name: "Minggu",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Senin",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Selasa",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Rabu",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Kamis",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Jum'at",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: "Sabtu",
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
  });
};
