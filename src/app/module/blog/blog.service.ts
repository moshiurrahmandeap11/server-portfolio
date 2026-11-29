import status from "http-status";
import { ObjectId } from "mongodb";
import { cloudinary } from "../../config/cloudinary.js";
import { getDB } from "../../config/db.js";
import {
  deleteCache,
  deleteCachePattern,
  getCache,
  setCache,
} from "../../config/redis.js";
import AppError from "../../errorHelpers/AppError.js";
import {
  IBlog,
  IBlogFiles,
  ICreateBlogPayload,
  IMediaAsset,
  IPaginatedBlogs,
  IUpdateBlogPayload,
} from "./blog.interface.js";

const COLLECTION = "blogs";
const BLOGS_LIST_CACHE_PREFIX = "blogs:list";
const BLOG_DETAIL_CACHE_PREFIX = "blogs:detail";
const DEFAULT_CACHE_TTL = 300;

const assertValidId = (id: string): ObjectId => {
  if (!ObjectId.isValid(id)) {
    throw new AppError(status.BAD_REQUEST, "Invalid blog ID format");
  }
  return new ObjectId(id);
};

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
    limit = 10
  ): Promise<{ result: IPaginatedBlogs; cached: boolean }> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, Math.min(50, limit));
    const skip = (safePage - 1) * safeLimit;
    const cacheKey = `${BLOGS_LIST_CACHE_PREFIX}:page:${safePage}:limit:${safeLimit}`;

    const cached = await getCache<IPaginatedBlogs>(cacheKey);
    if (cached) {
      return { result: cached, cached: true };
    }

    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    const [blogs, total] = await Promise.all([
      collection.find({}).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).toArray(),
      collection.countDocuments(),
    ]);

    const responseData: IPaginatedBlogs = {
      data: blogs,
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

  async getBlogById(id: string): Promise<IBlog> {
    const objectId = assertValidId(id);
    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    await collection.updateOne({ _id: objectId }, { $inc: { views: 1 } });
    const blog = await collection.findOne({ _id: objectId });

    if (!blog) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    return {
      ...blog,
      views: blog.views || 0,
      likes: blog.likes || 0,
    };
  },

  async incrementView(id: string): Promise<number> {
    const objectId = assertValidId(id);
    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    const updated = await collection.findOneAndUpdate(
      { _id: objectId },
      { $inc: { views: 1 } },
      { returnDocument: "after" }
    );

    if (!updated) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
    ]);

    return updated.views || 0;
  },

  async toggleLike(id: string, action: "like" | "unlike" = "like"): Promise<number> {
    const objectId = assertValidId(id);
    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    const increment = action === "unlike" ? -1 : 1;
    await collection.updateOne({ _id: objectId }, { $inc: { likes: increment } });
    const blog = await collection.findOne({ _id: objectId });

    if (!blog) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const currentLikes = Math.max(0, blog.likes || 0);
    if ((blog.likes || 0) < 0) {
      await collection.updateOne({ _id: objectId }, { $set: { likes: 0 } });
    }

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
    ]);

    return currentLikes;
  },

  async createBlog(
    payload: ICreateBlogPayload,
    files?: IBlogFiles
  ): Promise<IBlog> {
    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    const thumbnailFile = files?.thumbnail?.[0];
    const mediaFile = files?.media?.[0];

    const blog: IBlog = {
      title: payload.title,
      content: payload.content,
      author: payload.author,
      description: payload.description || payload.content.substring(0, 150),
      thumbnail: thumbnailFile ? toMediaAsset(thumbnailFile, true) : null,
      media: mediaFile ? toMediaAsset(mediaFile) : null,
      views: 0,
      likes: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(blog);
    await deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`);

    return { ...blog, _id: result.insertedId };
  },

  async updateBlog(
    id: string,
    payload: IUpdateBlogPayload,
    files?: IBlogFiles,
    partial = false
  ): Promise<IBlog> {
    const objectId = assertValidId(id);
    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    const existingBlog = await collection.findOne({ _id: objectId });
    if (!existingBlog) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    const updateData: Partial<IBlog> = {
      updatedAt: new Date(),
    };

    if (partial) {
      if (payload.title) updateData.title = payload.title;
      if (payload.content) updateData.content = payload.content;
      if (payload.author) updateData.author = payload.author;
      if (payload.description) updateData.description = payload.description;
    } else {
      updateData.title = payload.title || existingBlog.title;
      updateData.content = payload.content || existingBlog.content;
      updateData.author = payload.author || existingBlog.author;
      updateData.description = payload.description || existingBlog.description;
      updateData.thumbnail = existingBlog.thumbnail;
      updateData.media = existingBlog.media;
    }

    const thumbnailFile = files?.thumbnail?.[0];
    if (thumbnailFile) {
      await destroyCloudinaryAsset(existingBlog.thumbnail);
      updateData.thumbnail = toMediaAsset(thumbnailFile, true);
    }

    const mediaFile = files?.media?.[0];
    if (mediaFile) {
      await destroyCloudinaryAsset(existingBlog.media);
      updateData.media = toMediaAsset(mediaFile);
    }

    await collection.updateOne({ _id: objectId }, { $set: updateData });
    const updatedBlog = await collection.findOne({ _id: objectId });

    if (!updatedBlog) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
      setCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`, updatedBlog, DEFAULT_CACHE_TTL),
    ]);

    return updatedBlog;
  },

  async deleteBlog(id: string): Promise<void> {
    const objectId = assertValidId(id);
    const db = getDB();
    const collection = db.collection<IBlog>(COLLECTION);

    const blog = await collection.findOne({ _id: objectId });
    if (!blog) {
      throw new AppError(status.NOT_FOUND, "Blog not found");
    }

    await Promise.all([
      destroyCloudinaryAsset(blog.thumbnail),
      destroyCloudinaryAsset(blog.media),
    ]);

    await collection.deleteOne({ _id: objectId });

    await Promise.all([
      deleteCache(`${BLOG_DETAIL_CACHE_PREFIX}:${id}`),
      deleteCachePattern(`${BLOGS_LIST_CACHE_PREFIX}:*`),
    ]);
  },
};
