import bcrypt from 'bcrypt';

export default async function adminSeed(prisma) {
  const password = await bcrypt.hash('123456', 10);

  await prisma.admin.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      fullname: 'Super Admin',
      username: 'admin',
      password,
      created_at: new Date(),
      updated_at: new Date(),
    },
  });
}
