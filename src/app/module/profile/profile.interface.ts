export interface IProfilePicture {
  url: string;
  publicId: string;
  mediaType: "image";
}

export interface IResume {
  url: string;
  fileName: string;
}

export interface IProfile {
  id: string;
  _id: string;
  profilePicture: IProfilePicture | null;
  resume: IResume | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProfilePayload {
  resumeLink?: string;
}

export interface IProfileFiles {
  profilePicture?: Express.Multer.File[];
}
