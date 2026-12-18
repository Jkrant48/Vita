import { existsSync } from "node:fs";
import express from "express";
import { fileURLToPath } from "node:url";
import adminRoutes from "./routes/adminRoutes.js";
import destinationRoutes from "./routes/destinationRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import packageRoutes from "./routes/packageRoutes.js";
import tripRoutes from "./routes/tripRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const clientDistPath = fileURLToPath(new URL("../dist/", import.meta.url));
const clientIndexPath = fileURLToPath(
  new URL("../dist/index.html", import.meta.url),
);

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));

app.use("/api", healthRoutes);
app.use("/api/destinations", destinationRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/travel-requests", tripRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", (_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

if (existsSync(clientIndexPath)) {
  app.use(express.static(clientDistPath));
  app.use((request, response, next) => {
    if (
      request.method !== "GET" ||
      (request.path !== "/api" && request.path.startsWith("/api/")) ||
      /\.[^/]+$/.test(request.path)
    ) {
      return next();
    }

    response.sendFile(clientIndexPath, (error) => {
      if (error) next(error);
    });
  });
}

app.use(errorHandler);

export default app;
