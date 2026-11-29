import { ObjectId } from "mongodb";

export interface IProjectLink {
  name: string;
  url: string;
}

export interface IProjectThumbnail {
  url: string;
  publicId: string;
  mediaType: "image";
}

export interface IProject {
  _id?: ObjectId;
  id?: number;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  techStack: string[];
  features: string[];
  challenges: string[];
  learnings: string[];
  links: IProjectLink[];
  screenshots: string[];
  thumbnail: IProjectThumbnail | null;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateProjectPayload {
  title: string;
  slug: string;
  short_description: string;
  description: string;
  techStack: string[];
  features: string[];
  challenges: string[];
  learnings: string[];
  links: IProjectLink[];
  screenshots: string[];
  order?: number;
}

export type IUpdateProjectPayload = Partial<ICreateProjectPayload>;

export interface IProjectFiles {
  thumbnail?: Express.Multer.File[];
}
