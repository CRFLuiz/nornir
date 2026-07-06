import { Router, Request, Response } from "express";
import { ApiResponse } from "@repo/shared";
import { dashboardService } from "./service";
import { z } from "zod";
import { validate } from "../../middleware/validate";

const router = Router();

const createDashboardSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  filters: z
    .object({
      sources: z.array(z.string()).optional(),
      dimensions: z.array(z.string()).optional(),
      priorities: z.array(z.string()).optional(),
    })
    .optional(),
});

const updateDashboardSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  filters: z
    .object({
      sources: z.array(z.string()).optional(),
      dimensions: z.array(z.string()).optional(),
      priorities: z.array(z.string()).optional(),
    })
    .optional(),
});

const getUserId = (req: Request): string | null => {
  const id = req.headers["x-user-id"];
  return typeof id === "string" ? id : null;
};

router.get("/", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const dashboards = await dashboardService.list(userId);
  const response: ApiResponse<typeof dashboards> = {
    success: true,
    data: dashboards,
  };
  res.json(response);
});

router.get("/default", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const dashboard = await dashboardService.getDefault(userId);
  const response: ApiResponse<typeof dashboard> = {
    success: true,
    data: dashboard,
  };
  res.json(response);
});

router.get("/:id", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const dashboard = await dashboardService.getById(userId, id);
  const response: ApiResponse<typeof dashboard> = {
    success: true,
    data: dashboard,
  };
  res.json(response);
});

router.post(
  "/",
  validate(createDashboardSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const dashboard = await dashboardService.create(userId, req.body);
    const response: ApiResponse<typeof dashboard> = {
      success: true,
      data: dashboard,
    };
    res.status(201).json(response);
  }
);

router.put(
  "/:id",
  validate(updateDashboardSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const id = String(req.params.id);
    const dashboard = await dashboardService.update(userId, id, req.body);
    const response: ApiResponse<typeof dashboard> = {
      success: true,
      data: dashboard,
    };
    res.json(response);
  }
);

router.delete("/:id", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const result = await dashboardService.delete(userId, id);
  const response: ApiResponse<typeof result> = { success: true, data: result };
  res.json(response);
});

router.post("/:id/events/:eventId", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const eventId = String(req.params.eventId);
  const result = await dashboardService.addEvent(userId, id, eventId);
  const response: ApiResponse<typeof result> = { success: true, data: result };
  res.status(201).json(response);
});

router.delete("/:id/events/:eventId", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const eventId = String(req.params.eventId);
  const result = await dashboardService.removeEvent(userId, id, eventId);
  const response: ApiResponse<typeof result> = { success: true, data: result };
  res.json(response);
});

export default router;
