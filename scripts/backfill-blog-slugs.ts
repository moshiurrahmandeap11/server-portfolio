import "dotenv/config";
import { prisma } from "../src/app/lib/prisma.js";

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

async function main() {
  const blogs = await prisma.blog.findMany({
    where: { slug: null },
    orderBy: { createdAt: "asc" },
  });

  for (const b of blogs) {
    const base = slugify(b.title) || "blog";
    let candidate = base;
    let i = 1;
    while (await prisma.blog.findUnique({ where: { slug: candidate } })) {
      candidate = `${base}-${i++}`;
    }
    await prisma.blog.update({
      where: { id: b.id },
      data: { slug: candidate },
    });
  }

  console.log(`Backfilled slugs for ${blogs.length} blogs.`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
