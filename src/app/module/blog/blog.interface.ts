import { ObjectId } from "mongodb";

export interface IMediaAsset {
  url: string;
  publicId: string;
  mediaType: "image" | "video";
}

export interface IBlog {
  _id?: ObjectId;
  title: string;
  content: string;
  author: string;
  description: string;
  thumbnail: IMediaAsset | null;
  media: IMediaAsset | null;
  views: number;
  likes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateBlogPayload {
  title: string;
  content: string;
  author: string;
  description?: string;
}

export interface IUpdateBlogPayload {
  title?: string;
  content?: string;
  author?: string;
  description?: string;
}

export interface IBlogFiles {
  thumbnail?: Express.Multer.File[];
  media?: Express.Multer.File[];
}

export interface IPaginatedBlogs {
  data: IBlog[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}
