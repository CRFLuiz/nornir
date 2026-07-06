import express from "express";
import cors from "cors";
import helmet from "helmet";
import pino from "pino";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import healthRoutes from "./modules/health";
import userRoutes from "./modules/user/routes";
import eventRoutes from "./modules/event/routes";
import integrationRoutes from "./modules/integration/routes";
import dashboardRoutes from "./modules/dashboard/routes";
import alertRoutes from "./modules/alert/routes";
import aiRoutes from "./modules/ai/routes";
import { alertSseRouter } from "./modules/alert/sse";

const logger = pino({
  level: env.NODE_ENV === "production" ? "info" : "debug",
});

const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: env.NODE_ENV === "production" ? false : "*" }));
app.use(express.json());
app.use(pinoHttp({ logger }));

// Routes
app.use("/api", healthRoutes);
app.use("/api/auth", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/integrations", integrationRoutes);
app.use("/api/dashboards", dashboardRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/alerts", alertSseRouter);

// Error handling
app.use(errorHandler);

// Start server
app.listen(env.API_PORT, () => {
  logger.info(`Nornir API running on port ${env.API_PORT}`);
});

export default app;