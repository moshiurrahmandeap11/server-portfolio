export interface IProjectLink {
  name: string;
  url: string;
}

export interface IProjectMedia {
  url: string;
  publicId: string;
  mediaType: "image" | "video";
}

export interface IProjectDocAsset {
  name: string;
  url: string;
  publicId: string;
  mimeType: string;
  size: number;
}

export interface IProject {
  id: string;
  _id: string;
  title: string;
  slug: string;
  seoTitle?: string | null;
  seoKeywords?: string[];
  short_description: string;
  description: string;
  techStack: string[];
  features: string[];
  challenges: string[];
  learnings: string[];
  links: IProjectLink[];
  screenshots: string[];
  thumbnail: IProjectMedia | null;
  video: IProjectMedia | null;
  files: IProjectDocAsset[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateProjectPayload {
  title: string;
  slug: string;
  seoTitle?: string | null;
  seoKeywords?: string[];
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
  screenshots?: Express.Multer.File[];
  video?: Express.Multer.File[];
  files?: Express.Multer.File[];
}
