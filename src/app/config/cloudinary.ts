import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { env } from "./env.js";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

const allowedImageTypes = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];

const allowedVideoTypes = [
  "video/mp4",
  "video/quicktime",
  "video/mov",
  "video/avi",
  "video/x-msvideo",
  "video/x-matroska",
  "video/webm",
];

const allowedDocTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/zip",
  "application/x-zip-compressed",
];

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith("video/");
    const isImage = file.mimetype.startsWith("image/");
    const baseFolder = req.baseUrl?.includes("projects") ? "projects" : "blogs";

    if (isVideo) {
      return {
        folder: `${baseFolder}/videos`,
        resource_type: "video",
        transformation: [{ width: 1280, height: 720, crop: "limit" }],
      };
    }

    if (isImage) {
      return {
        folder: `${baseFolder}/images`,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
        transformation: [{ width: 1200, height: 800, crop: "limit" }],
      };
    }

    // Documents / raw files (PDF, DOCX, ZIP, etc.)
    const safeName = file.originalname
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/_{2,}/g, "_");
    return {
      folder: `${baseFolder}/files`,
      resource_type: "raw",
      public_id: `${Date.now()}-${safeName}`,
    };
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024,
    fieldSize: 10 * 1024 * 1024,
    fields: 30,
    files: 15,
  },
  fileFilter: (req, file, cb) => {
    const isVideo = file.mimetype.startsWith("video/");
    const isImage = file.mimetype.startsWith("image/");
    const isAllowed =
      allowedImageTypes.includes(file.mimetype) ||
      allowedVideoTypes.includes(file.mimetype) ||
      allowedDocTypes.includes(file.mimetype);

    if (!isAllowed) {
      cb(
        new Error(
          "Invalid file type. Allowed: images, videos, and documents (PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, MD, CSV, ZIP)."
        )
      );
      return;
    }

    const contentLength = Number(req.headers["content-length"] || 0);
    if (isImage && contentLength > 10 * 1024 * 1024) {
      cb(new Error("Image file size must be less than 10MB!"));
      return;
    }

    if (isVideo && contentLength > 100 * 1024 * 1024) {
      cb(new Error("Video file size must be less than 100MB!"));
      return;
    }

    if (allowedImageTypes.includes(file.mimetype) || allowedVideoTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only images and videos are allowed!"));
    }
  },
});

export { cloudinary, upload };
