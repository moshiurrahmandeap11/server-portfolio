import { Prisma, Project } from "@prisma/client";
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
  ICreateProjectPayload,
  IProject,
  IProjectDocAsset,
  IProjectFiles,
  IProjectLink,
  IProjectMedia,
  IUpdateProjectPayload,
} from "./project.interface.js";

const PROJECTS_LIST_CACHE_KEY = "projects:list";
const PROJECT_DETAIL_CACHE_PREFIX = "projects:detail";
const DEFAULT_CACHE_TTL = 300;

const mapProject = (project: Project): IProject => ({
  id: project.id,
  _id: project.id,
  title: project.title,
  slug: project.slug,
  seoTitle: project.seoTitle ?? null,
  seoKeywords: project.seoKeywords ?? [],
  short_description: project.shortDescription,
  description: project.description,
  techStack: project.techStack,
  features: project.features,
  challenges: project.challenges,
  learnings: project.learnings,
  links: (project.links as unknown as IProjectLink[]) ?? [],
  screenshots: project.screenshots,
  thumbnail: (project.thumbnail as unknown as IProjectMedia | null) ?? null,
  video: (project.video as unknown as IProjectMedia | null) ?? null,
  files: (project.files as unknown as IProjectDocAsset[]) ?? [],
  order: project.order,
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

const toDocAssets = (docFiles?: Express.Multer.File[]): IProjectDocAsset[] =>
  (docFiles ?? []).map((f) => ({
    name: f.originalname,
    url: f.path,
    publicId: f.filename,
    mimeType: f.mimetype,
    size: f.size,
  }));

export const projectService = {
  async getAllProjects(): Promise<IProject[]> {
    const cached = await getCache<IProject[]>(PROJECTS_LIST_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const projects = await prisma.project.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    const mapped = projects.map(mapProject);
    await setCache(PROJECTS_LIST_CACHE_KEY, mapped, DEFAULT_CACHE_TTL);
    return mapped;
  },

  async getProjectBySlug(slug: string): Promise<IProject> {
    const cacheKey = `${PROJECT_DETAIL_CACHE_PREFIX}:${slug}`;
    const cached = await getCache<IProject>(cacheKey);
    if (cached) {
      return cached;
    }

    const project = await prisma.project.findUnique({ where: { slug } });
    if (!project) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    const mapped = mapProject(project);
    await setCache(cacheKey, mapped, DEFAULT_CACHE_TTL);
    return mapped;
  },

  async createProject(
    payload: ICreateProjectPayload,
    files?: IProjectFiles
  ): Promise<IProject> {
    const existing = await prisma.project.findUnique({ where: { slug: payload.slug } });
    if (existing) {
      throw new AppError(status.CONFLICT, "Project with this slug already exists");
    }

    const thumbnailFile = files?.thumbnail?.[0];
    const videoFile = files?.video?.[0];
    const uploadedScreenshots = (files?.screenshots ?? []).map((f) => f.path);
    const allScreenshots = [...(payload.screenshots || []), ...uploadedScreenshots];

    const created = await prisma.project.create({
      data: {
        title: payload.title,
        slug: payload.slug,
        seoTitle: payload.seoTitle ?? null,
        seoKeywords: payload.seoKeywords ?? [],
        shortDescription: payload.short_description,
        description: payload.description,
        techStack: payload.techStack ?? [],
        features: payload.features ?? [],
        challenges: payload.challenges ?? [],
        learnings: payload.learnings ?? [],
        links: (payload.links ?? []) as unknown as Prisma.InputJsonValue,
        screenshots: allScreenshots,
        thumbnail: thumbnailFile
          ? ({
              url: thumbnailFile.path,
              publicId: thumbnailFile.filename,
              mediaType: "image",
            } as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        video: videoFile
          ? ({
              url: videoFile.path,
              publicId: videoFile.filename,
              mediaType: "video",
            } as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        files: toDocAssets(files?.files) as unknown as Prisma.InputJsonValue,
        order: payload.order ?? 0,
      },
    });

    await deleteCache(PROJECTS_LIST_CACHE_KEY);
    return mapProject(created);
  },

  async updateProject(
    slug: string,
    payload: IUpdateProjectPayload,
    files?: IProjectFiles
  ): Promise<IProject> {
    const existing = await prisma.project.findUnique({ where: { slug } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    const existingMapped = mapProject(existing);
    const data: Prisma.ProjectUpdateInput = {};

    if (payload.title !== undefined) data.title = payload.title;
    if (payload.slug !== undefined) data.slug = payload.slug;
    if (payload.seoTitle !== undefined) data.seoTitle = payload.seoTitle;
    if (payload.seoKeywords !== undefined) data.seoKeywords = payload.seoKeywords;
    if (payload.short_description !== undefined)
      data.shortDescription = payload.short_description;
    if (payload.description !== undefined) data.description = payload.description;
    if (payload.techStack !== undefined) data.techStack = payload.techStack;
    if (payload.features !== undefined) data.features = payload.features;
    if (payload.challenges !== undefined) data.challenges = payload.challenges;
    if (payload.learnings !== undefined) data.learnings = payload.learnings;
    if (payload.links !== undefined)
      data.links = payload.links as unknown as Prisma.InputJsonValue;
    if (payload.order !== undefined) data.order = payload.order;

    const uploadedScreenshots = (files?.screenshots ?? []).map((f) => f.path);
    if (payload.screenshots !== undefined || uploadedScreenshots.length > 0) {
      const baseScreenshots =
        payload.screenshots !== undefined ? payload.screenshots : existing.screenshots;
      data.screenshots = [...baseScreenshots, ...uploadedScreenshots];
    }

    const thumbnailFile = files?.thumbnail?.[0];
    if (thumbnailFile) {
      if (existingMapped.thumbnail?.publicId) {
        await cloudinary.uploader.destroy(existingMapped.thumbnail.publicId);
      }
      data.thumbnail = {
        url: thumbnailFile.path,
        publicId: thumbnailFile.filename,
        mediaType: "image",
      } as unknown as Prisma.InputJsonValue;
    }

    const videoFile = files?.video?.[0];
    if (videoFile) {
      if (existingMapped.video?.publicId) {
        await cloudinary.uploader.destroy(existingMapped.video.publicId, {
          resource_type: "video",
        });
      }
      data.video = {
        url: videoFile.path,
        publicId: videoFile.filename,
        mediaType: "video",
      } as unknown as Prisma.InputJsonValue;
    }

    if (files?.files?.length) {
      data.files = [
        ...existingMapped.files,
        ...toDocAssets(files.files),
      ] as unknown as Prisma.InputJsonValue;
    }

    const updated = await prisma.project.update({
      where: { slug },
      data,
    });

    await Promise.all([
      deleteCache(PROJECTS_LIST_CACHE_KEY),
      deleteCachePattern(`${PROJECT_DETAIL_CACHE_PREFIX}:${slug}*`),
    ]);

    return mapProject(updated);
  },

  async deleteProject(slug: string): Promise<void> {
    const existing = await prisma.project.findUnique({ where: { slug } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Project not found");
    }

    const existingMapped = mapProject(existing);
    await Promise.all([
      existingMapped.thumbnail?.publicId
        ? cloudinary.uploader.destroy(existingMapped.thumbnail.publicId)
        : Promise.resolve(),
      existingMapped.video?.publicId
        ? cloudinary.uploader.destroy(existingMapped.video.publicId, {
            resource_type: "video",
          })
        : Promise.resolve(),
      ...existingMapped.files.map((f) =>
        f.publicId
          ? cloudinary.uploader.destroy(f.publicId, { resource_type: "raw" })
          : Promise.resolve()
      ),
    ]);

    await prisma.project.delete({ where: { slug } });

    await Promise.all([
      deleteCache(PROJECTS_LIST_CACHE_KEY),
      deleteCache(`${PROJECT_DETAIL_CACHE_PREFIX}:${slug}`),
    ]);
  },
};
