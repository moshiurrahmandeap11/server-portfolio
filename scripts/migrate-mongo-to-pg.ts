import "dotenv/config";
import dns from "dns";
import { MongoClient } from "mongodb";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/app/lib/prisma.js";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const staticProjects = [
  {
    title: "BookShelf",
    slug: "book-shelf",
    short_description:
      "BookShelf is a modern full-stack web application that revolutionizes the way people discover, purchase, and manage digital books.",
    description:
      "BookShelf is a modern full-stack web application that revolutionizes the way people discover, purchase, and manage digital books. The platform provides a seamless experience for readers, authors, and administrators with features including user authentication, book listings, shopping cart functionality, wishlist management, reviews and ratings system, AI-powered chatbot assistance, and comprehensive admin dashboard.",
    techStack: ["Next.js", "Node.js", "Express.js", "MongoDB", "NodeMailer", "JWT", "GROQ SDK", "Firebase", "Tailwind CSS"],
    features: [
      "User registration and secure JWT authentication",
      "Book browsing with advanced filters (category, price, search)",
      "Shopping cart and secure checkout process",
      "Personal wishlist and reading history",
      "Book reviews and star ratings system",
      "AI-powered chatbot for book recommendations",
      "Author dashboard for book management",
      "Admin panel for complete platform control",
      "Email notifications via Nodemailer",
      "Google social login integration",
      "Real-time chat history storage",
    ],
    challenges: [
      "Authentication & Authorization System",
      "Real-time AI Chatbot Integration",
      "Image Upload & Cloudinary Integration",
      "Shopping Cart & Wishlist Synchronization",
      "Responsive Admin Dashboard",
      "Email System with Nodemailer",
      "Database Schema Design",
      "Search & Filter Performance",
    ],
    learnings: [
      "Next.js App Router Mastery",
      "JWT Authentication Best Practices",
      "MongoDB Aggregation & Indexing",
      "Cloudinary Image Management",
      "AI Integration with Groq API",
      "Real-time UI Updates",
      "Error Handling & User Feedback",
      "Responsive Design Patterns",
    ],
    links: [
      { name: "Live Demo", url: "https://client-bookshelf.vercel.app/" },
      { name: "GitHub", url: "https://github.com/moshiurrahmandeap11/client-bookshelf" },
    ],
    screenshots: [
      "https://i.postimg.cc/tgyxgqPR/Screenshot-from-2026-04-28-19-42-08.png",
      "https://i.postimg.cc/fLPyYD3G/Screenshot-from-2026-04-28-19-42-15.png",
      "https://i.postimg.cc/rwT1DN2q/Screenshot-from-2026-04-28-19-42-22.png",
    ],
    order: 0,
  },
];

async function migrate() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is required to migrate data from MongoDB");
  }

  const mongo = new MongoClient(mongoUri);
  await mongo.connect();
  const db = mongo.db("moshiur_dev");

  // 1. Blogs
  const blogs = await db.collection("blogs").find({}).toArray();
  for (const b of blogs) {
    const id = b._id.toString();
    await prisma.blog.upsert({
      where: { id },
      update: {},
      create: {
        id,
        title: b.title || "Untitled",
        content: b.content || "",
        author: b.author || "Moshiur Rahman",
        description: b.description || "",
        thumbnail: b.thumbnail ? (b.thumbnail as Prisma.InputJsonValue) : Prisma.JsonNull,
        media: b.media ? (b.media as Prisma.InputJsonValue) : Prisma.JsonNull,
        views: Number(b.views || 0),
        likes: Number(b.likes || 0),
        createdAt: b.createdAt ? new Date(b.createdAt) : new Date(),
        updatedAt: b.updatedAt ? new Date(b.updatedAt) : new Date(),
      },
    });
  }
  console.log(`Migrated ${blogs.length} blogs`);

  // 2. Contacts
  const contacts = await db.collection("contacts").find({}).toArray();
  for (const c of contacts) {
    const id = c._id.toString();
    await prisma.contact.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name: c.name || "",
        email: c.email || "",
        message: c.message || "",
        isRead: Boolean(c.isRead),
        createdAt: c.createdAt ? new Date(c.createdAt) : new Date(),
        updatedAt: c.updatedAt ? new Date(c.updatedAt) : new Date(),
      },
    });
  }
  console.log(`Migrated ${contacts.length} contacts`);

  // 3. Profile
  const profiles = await db.collection("profile").find({}).toArray();
  for (const p of profiles) {
    const id = p._id.toString();
    await prisma.profile.upsert({
      where: { id },
      update: {},
      create: {
        id,
        profilePicture: p.profilePicture ? (p.profilePicture as Prisma.InputJsonValue) : Prisma.JsonNull,
        resume: p.resume ? (p.resume as Prisma.InputJsonValue) : Prisma.JsonNull,
        createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
        updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      },
    });
  }
  console.log(`Migrated ${profiles.length} profiles`);

  // 4. Projects (from MongoDB if any, else seed BookShelf sample if empty)
  const mongoProjects = await db.collection("projects").find({}).toArray();
  for (const pr of mongoProjects) {
    await prisma.project.upsert({
      where: { slug: pr.slug },
      update: {},
      create: {
        id: pr._id.toString(),
        title: pr.title,
        slug: pr.slug,
        shortDescription: pr.short_description || "",
        description: pr.description || "",
        techStack: pr.techStack || [],
        features: pr.features || [],
        challenges: pr.challenges || [],
        learnings: pr.learnings || [],
        links: (pr.links || []) as Prisma.InputJsonValue,
        screenshots: pr.screenshots || [],
        thumbnail: pr.thumbnail ? (pr.thumbnail as Prisma.InputJsonValue) : Prisma.JsonNull,
        order: Number(pr.order || 0),
        createdAt: pr.createdAt ? new Date(pr.createdAt) : new Date(),
        updatedAt: pr.updatedAt ? new Date(pr.updatedAt) : new Date(),
      },
    });
  }
  console.log(`Migrated ${mongoProjects.length} projects from MongoDB`);

  if (mongoProjects.length === 0) {
    for (const sp of staticProjects) {
      await prisma.project.upsert({
        where: { slug: sp.slug },
        update: {},
        create: {
          title: sp.title,
          slug: sp.slug,
          shortDescription: sp.short_description,
          description: sp.description,
          techStack: sp.techStack,
          features: sp.features,
          challenges: sp.challenges,
          learnings: sp.learnings,
          links: sp.links as Prisma.InputJsonValue,
          screenshots: sp.screenshots,
          order: sp.order,
        },
      });
    }
  }

  await mongo.close();
  await prisma.$disconnect();
  console.log("MongoDB -> PostgreSQL migration complete!");
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
