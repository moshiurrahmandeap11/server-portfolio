import { Server } from "http";
import app from "./app.js";
import { env } from "./app/config/env.js";
import { closeDB, connectDB } from "./app/lib/prisma.js";

let server: Server;

const bootstrap = async () => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log(`Moshiur server running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

const handleExit = async () => {
  await closeDB();
  if (server) {
    server.close(() => {
      console.log("Server closed gracefully.");
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

if (!process.env.VERCEL) {
  process.on("SIGTERM", handleExit);
  process.on("SIGINT", handleExit);
  bootstrap();
}

export default app;
