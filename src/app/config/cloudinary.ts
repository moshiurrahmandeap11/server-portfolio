import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { env } from "./env.js";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (_req, file) => {
    const isVideo = file.mimetype.startsWith("video/");

    return {
      folder: "blogs",
      resource_type: "auto",
      allowed_formats: isVideo
        ? ["mp4", "mov", "avi", "mkv"]
        : ["jpg", "jpeg", "png", "gif", "webp"],
      transformation: isVideo
        ? [{ width: 1280, height: 720, crop: "limit" }]
        : [{ width: 1200, height: 800, crop: "limit" }],
    };
  },
});

const allowedImageTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
const allowedVideoTypes = ["video/mp4", "video/mov", "video/avi", "video/mkv"];

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024,
    fieldSize: 10 * 1024 * 1024,
    fields: 20,
    files: 10,
  },
  fileFilter: (req, file, cb) => {
    const isVideo = file.mimetype.startsWith("video/");
    const isImage = file.mimetype.startsWith("image/");
    const contentLength = Number(req.headers["content-length"] || 0);

    if (isImage && contentLength > 5 * 1024 * 1024) {
      cb(new Error("Image file size must be less than 5MB!"));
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
