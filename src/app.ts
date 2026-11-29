import cors, { CorsOptions } from "cors";
import express, { Application, Request, Response } from "express";
import helmet from "helmet";
import { env } from "./app/config/env.js";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler.js";
import { notFound } from "./app/middleware/notFound.js";
import { apiLimiter } from "./app/middleware/rateLimiter.js";
import { IndexRoutes } from "./app/routes/index.js";

const app: Application = express();

// Security headers
app.use(helmet());

// Rate limiter for all requests
app.use(apiLimiter);

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// CORS configuration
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
