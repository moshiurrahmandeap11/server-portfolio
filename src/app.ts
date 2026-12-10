import cors, { CorsOptions } from "cors";
import express, { Application, Request, Response } from "express";
import helmet from "helmet";
import { env } from "./app/config/env.js";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler.js";
import { notFound } from "./app/middleware/notFound.js";
import { apiLimiter, apiWriteGuard } from "./app/middleware/rateLimiter.js";
import { IndexRoutes } from "./app/routes/index.js";

const app: Application = express();

// Trust Vercel / reverse-proxy headers for accurate per-IP rate limiting
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS configuration (registered before rate limiters so 429 responses include CORS headers)
const envAllowedOrigins = env.ALLOWED_ORIGINS
  ? env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
  : [];

const allowedOrigins = [
  "https://moshiur.pro",
  "https://www.moshiur.pro",
  "http://localhost:3000",
  ...envAllowedOrigins,
];

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS policy: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
};

app.use(cors(corsOptions));

// Rate limiters across all endpoints (global read/general + stricter write protection on /api)
app.use(apiLimiter);
app.use("/api", apiWriteGuard);

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// API routes
app.use("/api", IndexRoutes);

// Health check
app.get("/", (_req: Request, res: Response) => {
  res.send("Moshiur.pro server is running rapidly");
});

// 404 & Global error handler
app.use(notFound);
app.use(globalErrorHandler);

export default app;
