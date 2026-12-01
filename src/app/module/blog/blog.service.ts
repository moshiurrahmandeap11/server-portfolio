import { Blog, Prisma } from "@prisma/client";
import status from "http-status";
import { cloudinary } from "../../config/cloudinary.js";
import {
  deleteCache,
  deleteCachePattern,
  getCache,
  setCache,
} from "../../config/redis.js";
import AppError from "../../errorHelpers/AppError.js";
import { prisma } from "../../lib/prisma.js";
import {
  IBlog,
  IBlogFiles,
  ICreateBlogPayload,
  IDocAsset,
  IMediaAsset,
  IPaginatedBlogs,
  IUpdateBlogPayload,
} from "./blog.interface.js";

const BLOGS_LIST_CACHE_PREFIX = "blogs:list";
const BLOG_DETAIL_CACHE_PREFIX = "blogs:detail";
const DEFAULT_CACHE_TTL = 300;

const computeReadTime = (content: string): number => {
  const text = content.replace(/<[^>]*>/g, "");
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(wordCount / 200));
};

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const generateUniqueSlug = async (
  titleOrSlug: string,
  excludeId?: string
): Promise<string> => {
  const base = slugify(titleOrSlug) || `blog-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (true) {
    const existing = await prisma.blog.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    candidate = `${base}-${counter++}`;
  }
};

const mapBlog = (blog: Blog, includeContent = true): IBlog => ({
  id: blog.id,
  _id: blog.id,
  title: blog.title,
  slug: blog.slug ?? null,
  content: includeContent ? blog.content : "",
  author: blog.author,
  description: blog.description,
  metaTitle: blog.metaTitle ?? null,
  metaDescription: blog.metaDescription ?? null,
  focusKeyword: blog.focusKeyword ?? null,
  secondaryKeywords: blog.secondaryKeywords ?? [],
  category: blog.category ?? null,
  tags: blog.tags ?? [],
  thumbnail: (blog.thumbnail as unknown as IMediaAsset | null) ?? null,
  media: (blog.media as unknown as IMediaAsset | null) ?? null,
  files: (blog.files as unknown as IDocAsset[]) ?? [],
  views: blog.views,
  likes: blog.likes,
  readTime: computeReadTime(blog.content),
  createdAt: blog.createdAt,
  updatedAt: blog.updatedAt,
});

const toDocAssets = (docFiles?: Express.Multer.File[]): IDocAsset[] =>
  (docFiles ?? []).map((f) => ({
    name: f.originalname,
    url: f.path,
    publicId: f.filename,
    mimeType: f.mimetype,
    size: f.size,
  }));

const toMediaAsset = (
  file: Express.Multer.File,
  forceImage = false
): IMediaAsset => ({
  url: file.path,
  publicId: file.filename,
  mediaType:
    !forceImage && file.mimetype.startsWith("video/") ? "video" : "image",
});

const destroyCloudinaryAsset = async (asset: IMediaAsset | null | undefined) => {
  if (asset?.publicId) {
    await cloudinary.uploader.destroy(asset.publicId);
  }
};

export const blogService = {
  async getAllBlogs(
    page = 1,
    limit = 10,
    summary = false
  ): Promise<{ result: IPaginatedBlogs; cached: boolean }> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, Math.min(50, limit));
    const skip = (safePage - 1) * safeLimit;
    const cacheKey = `${BLOGS_LIST_CACHE_PREFIX}:page:${safePage}:limit:${safeLimit}:summary:${summary}`;

    const cached = await getCache<IPaginatedBlogs>(cacheKey);
    if (cached) {
      return { result: cached, cached: true };
    }

    const [blogs, total] = await Promise.all([
      prisma.blog.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take: safeLimit,
      }),
      prisma.blog.count(),
    ]);

    const responseData: IPaginatedBlogs = {
      data: blogs.map((b) => mapBlog(b, !summary)),
      pagination: {
        currentPage: safePage,
        totalPages: Math.ceil(total / safeLimit),
        totalItems: total,
        itemsPerPage: safeLimit,
      },
    };

    await setCache(cacheKey, responseData, DEFAULT_CACHE_TTL);
    return { result: responseData, cached: false };
  },

  async getBlogById(idOrSlug: string): Promise<IBlog> {
    const existing = await prisma.blog.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const updated = await prisma.blog.update({
      where: { id: existing.id },
      data: { views: { increment: 1 } },
    });

    return mapBlog(updated);
  },

  async incrementView(id: string): Promise<number> {
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const updated = await prisma.blog.update({
      where: { id },
      data: { views: { increment: 1 } },
    });

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
    ]);

    return updated.views;
  },

  async toggleLike(id: string, action: "like" | "unlike" = "like"): Promise<number> {
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const nextLikes = Math.max(0, existing.likes + (action === "unlike" ? -1 : 1));
    const updated = await prisma.blog.update({
      where: { id },
      data: { likes: nextLikes },
    });

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
    ]);

    return updated.likes;
  },

  async createBlog(
    payload: ICreateBlogPayload,
    files?: IBlogFiles
  ): Promise<IBlog> {
    const thumbnailFile = files?.thumbnail?.[0];
    const mediaFile = files?.media?.[0];
    const slug = await generateUniqueSlug(payload.slug || payload.title);

    const created = await prisma.blog.create({
      data: {
        title: payload.title,
        slug,
        content: payload.content,
        author: payload.author,
        description: payload.description || payload.content.substring(0, 150),
        metaTitle: payload.metaTitle || null,
        metaDescription: payload.metaDescription || null,
        focusKeyword: payload.focusKeyword || null,
        secondaryKeywords: payload.secondaryKeywords ?? [],
        category: payload.category || null,
        tags: payload.tags ?? [],
        thumbnail: thumbnailFile
          ? (toMediaAsset(thumbnailFile, true) as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        media: mediaFile
          ? (toMediaAsset(mediaFile) as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        files: toDocAssets(files?.files) as unknown as Prisma.InputJsonValue,
      },
    });

    await deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`);
    return mapBlog(created);
  },

  async updateBlog(
    id: string,
    payload: IUpdateBlogPayload,
    files?: IBlogFiles,
    partial = false
  ): Promise<IBlog> {
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const existingMapped = mapBlog(existing);
    const data: Prisma.BlogUpdateInput = {};

    if (partial) {
      if (payload.title) data.title = payload.title;
      if (payload.slug) data.slug = await generateUniqueSlug(payload.slug, id);
      if (payload.content) data.content = payload.content;
      if (payload.author) data.author = payload.author;
      if (payload.description !== undefined) data.description = payload.description;
      if (payload.metaTitle !== undefined) data.metaTitle = payload.metaTitle || null;
      if (payload.metaDescription !== undefined)
        data.metaDescription = payload.metaDescription || null;
      if (payload.focusKeyword !== undefined)
        data.focusKeyword = payload.focusKeyword || null;
      if (payload.secondaryKeywords !== undefined)
        data.secondaryKeywords = payload.secondaryKeywords;
      if (payload.category !== undefined) data.category = payload.category || null;
      if (payload.tags !== undefined) data.tags = payload.tags;
    } else {
      data.title = payload.title || existing.title;
      if (payload.slug) {
        data.slug = await generateUniqueSlug(payload.slug, id);
      }
      data.content = payload.content || existing.content;
      data.author = payload.author || existing.author;
      data.description = payload.description || existing.description;
      if (payload.metaTitle !== undefined) data.metaTitle = payload.metaTitle || null;
      if (payload.metaDescription !== undefined)
        data.metaDescription = payload.metaDescription || null;
      if (payload.focusKeyword !== undefined)
        data.focusKeyword = payload.focusKeyword || null;
      if (payload.secondaryKeywords !== undefined)
        data.secondaryKeywords = payload.secondaryKeywords;
      if (payload.category !== undefined) data.category = payload.category || null;
      if (payload.tags !== undefined) data.tags = payload.tags;
    }

    const thumbnailFile = files?.thumbnail?.[0];
    if (thumbnailFile) {
      await destroyCloudinaryAsset(existingMapped.thumbnail);
      data.thumbnail = toMediaAsset(thumbnailFile, true) as unknown as Prisma.InputJsonValue;
    }

    const mediaFile = files?.media?.[0];
    if (mediaFile) {
      await destroyCloudinaryAsset(existingMapped.media);
      data.media = toMediaAsset(mediaFile) as unknown as Prisma.InputJsonValue;
    }

    if (files?.files?.length) {
      const mergedDocs = [...existingMapped.files, ...toDocAssets(files.files)];
      data.files = mergedDocs as unknown as Prisma.InputJsonValue;
    }

    const updated = await prisma.blog.update({
      where: { id },
      data,
    });

    const mapped = mapBlog(updated);

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
      setCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`, mapped, DEFAULT_CACHE_TTL),
    ]);

    return mapped;
  },

  async deleteBlog(id: string): Promise<void> {
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const mapped = mapBlog(existing);
    await Promise.all([
      destroyCloudinaryAsset(mapped.thumbnail),
      destroyCloudinaryAsset(mapped.media),
      ...mapped.files.map((f) =>
        f.publicId
          ? cloudinary.uploader.destroy(f.publicId, { resource_type: "raw" })
          : Promise.resolve()
      ),
    ]);

    await prisma.blog.delete({ where: { id } });

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
    ]);
  },
};
