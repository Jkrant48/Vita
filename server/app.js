import express from "express";
import adminRoutes from "./routes/adminRoutes.js";
import destinationRoutes from "./routes/destinationRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import packageRoutes from "./routes/packageRoutes.js";
import tripRoutes from "./routes/tripRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));

app.use("/api", healthRoutes);
app.use("/api/destinations", destinationRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/travel-requests", tripRoutes);
app.use("/api/admin", adminRoutes);
app.use(errorHandler);

export default app;
