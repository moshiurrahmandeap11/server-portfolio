export interface IMediaAsset {
  url: string;
  publicId: string;
  mediaType: "image" | "video";
}

export interface IDocAsset {
  name: string;
  url: string;
  publicId: string;
  mimeType: string;
  size: number;
}

export interface IBlog {
  id: string;
  _id: string;
  title: string;
  slug: string | null;
  content: string;
  author: string;
  description: string;
  thumbnail: IMediaAsset | null;
  media: IMediaAsset | null;
  files: IDocAsset[];
  views: number;
  likes: number;
  readTime?: number;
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
  files?: Express.Multer.File[];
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
