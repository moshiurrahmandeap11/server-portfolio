import status from "http-status";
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
  ICreateProjectPayload,
  IProject,
  IProjectFiles,
  IUpdateProjectPayload,
} from "./project.interface.js";

const COLLECTION = "projects";
const PROJECTS_LIST_CACHE_KEY = "projects:list";
const PROJECT_DETAIL_CACHE_PREFIX = "projects:detail";
const DEFAULT_CACHE_TTL = 300;

export const projectService = {
  async getAllProjects(): Promise<IProject[]> {
    const cached = await getCache<IProject[]>(PROJECTS_LIST_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const db = getDB();
    const projects = await db
      .collection<IProject>(COLLECTION)
      .find({})
      .sort({ order: 1, createdAt: -1 })
      .toArray();

    await setCache(PROJECTS_LIST_CACHE_KEY, projects, DEFAULT_CACHE_TTL);
    return projects;
  },

  async getProjectBySlug(slug: string): Promise<IProject> {
    const cacheKey = `${PROJECT_DETAIL_CACHE_PREFIX}:${slug}`;
    const cached = await getCache<IProject>(cacheKey);
    if (cached) {
      return cached;
    }

    const db = getDB();
    const project = await db.collection<IProject>(COLLECTION).findOne({ slug });

    if (!project) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    await setCache(cacheKey, project, DEFAULT_CACHE_TTL);
    return project;
  },

  async createProject(
    payload: ICreateProjectPayload,
    files?: IProjectFiles
  ): Promise<IProject> {
    const db = getDB();
    const collection = db.collection<IProject>(COLLECTION);

    const existing = await collection.findOne({ slug: payload.slug });
    if (existing) {
      throw new AppError(status.CONFLICT, "Project with this slug already exists");
    }

    const thumbnailFile = files?.thumbnail?.[0];
    const project: IProject = {
      title: payload.title,
      slug: payload.slug,
      short_description: payload.short_description,
      description: payload.description,
      techStack: payload.techStack,
      features: payload.features,
      challenges: payload.challenges,
      learnings: payload.learnings,
      links: payload.links,
      screenshots: payload.screenshots,
      thumbnail: thumbnailFile
        ? {
            url: thumbnailFile.path,
            publicId: thumbnailFile.filename,
            mediaType: "image",
          }
        : null,
      order: payload.order ?? 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(project);
    await deleteCache(PROJECTS_LIST_CACHE_KEY);

    return { ...project, _id: result.insertedId };
  },

  async updateProject(
    slug: string,
    payload: IUpdateProjectPayload,
    files?: IProjectFiles
  ): Promise<IProject> {
    const db = getDB();
    const collection = db.collection<IProject>(COLLECTION);

    const existing = await collection.findOne({ slug });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    const updateData: Partial<IProject> = {
      ...payload,
      updatedAt: new Date(),
    };

    const thumbnailFile = files?.thumbnail?.[0];
    if (thumbnailFile) {
      if (existing.thumbnail?.publicId) {
        await cloudinary.uploader.destroy(existing.thumbnail.publicId);
      }
      updateData.thumbnail = {
        url: thumbnailFile.path,
        publicId: thumbnailFile.filename,
        mediaType: "image",
      };
    }

    await collection.updateOne({ _id: existing._id }, { $set: updateData });
    const updated = await collection.findOne({ _id: existing._id });

    if (!updated) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    await Promise.all([
      deleteCache(PROJECTS_LIST_CACHE_KEY),
      deleteCachePattern(`${PROJECT_DETAIL_CACHE_PREFIX}:${slug}*`),
    ]);

    return updated;
  },

  async deleteProject(slug: string): Promise<void> {
    const db = getDB();
    const collection = db.collection<IProject>(COLLECTION);

    const existing = await collection.findOne({ slug });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    if (existing.thumbnail?.publicId) {
      await cloudinary.uploader.destroy(existing.thumbnail.publicId);
    }

    await collection.deleteOne({ _id: existing._id });

    await Promise.all([
      deleteCache(PROJECTS_LIST_CACHE_KEY),
      deleteCache(`${PROJECT_DETAIL_CACHE_PREFIX}:${slug}`),
    ]);
  },
};
