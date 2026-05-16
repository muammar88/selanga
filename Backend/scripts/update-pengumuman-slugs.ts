import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main() {
  const list = await prisma.pengumuman.findMany({
    where: { slug: null },
  });

  console.log(`Found ${list.length} records without slug.`);

  for (const item of list) {
    const slug = generateSlug(item.title);
    await prisma.pengumuman.update({
      where: { id: item.id },
      data: { slug },
    });
    console.log(`Updated ID ${item.id} with slug: ${slug}`);
  }
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());
