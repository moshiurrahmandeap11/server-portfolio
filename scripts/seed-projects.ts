import "dotenv/config";
import fs from "fs";
import { prisma } from "../src/app/lib/prisma.js";

async function seedProjects() {
  const raw = fs.readFileSync("./scripts/migrate-projects.js", "utf8");
  const match = raw.match(/const staticProjects = (\[[\s\S]*?\]);/);
  if (!match) {
    throw new Error("Could not parse staticProjects from migrate-projects.js");
  }

  const projects = eval(match[1]) as Array<{
    title: string;
    slug: string;
    short_description: string;
    description: string;
    techStack?: string[];
    features?: string[];
    challenges?: string[];
    learnings?: string[];
    links?: Array<{ name: string; url: string }>;
    screenshots?: string[];
    order?: number;
  }>;

  for (const p of projects) {
    await prisma.project.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        title: p.title,
        slug: p.slug,
        shortDescription: p.short_description,
        description: p.description,
        techStack: p.techStack || [],
        features: p.features || [],
        challenges: p.challenges || [],
        learnings: p.learnings || [],
        links: p.links || [],
        screenshots: p.screenshots || [],
        order: p.order ?? 0,
      },
    });
  }

  console.log(`Seeded ${projects.length} projects into PostgreSQL.`);
  await prisma.$disconnect();
}

seedProjects().catch((err) => {
  console.error("Project seed failed:", err);
  process.exit(1);
});
