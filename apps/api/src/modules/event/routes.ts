import { Router, Request, Response } from "express";
import { z } from "zod";
import { ApiResponse } from "@repo/shared";
import { validate } from "../../middleware/validate";
import { eventService } from "./service";

const router = Router();

const createEventSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime().optional(),
  source: z.enum(["gmail", "google_calendar", "slack", "manual"]),
  temporalDimension: z.enum(["urd", "verdandi", "skuld"]),
  priority: z.enum(["critical", "high", "medium", "low"]).default("medium"),
});

const queryEventsSchema = z.object({
  dimension: z.enum(["urd", "verdandi", "skuld"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(50),
  offset: z.coerce.number().min(0).default(0),
});

const getUserId = (req: Request): string | null => {
  const id = req.headers["x-user-id"];
  return typeof id === "string" ? id : null;
};

router.get(
  "/",
  validate(queryEventsSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const result = await eventService.list(userId, req.body);
    const response: ApiResponse<typeof result> = { success: true, data: result };
    res.json(response);
  }
);

router.get("/today", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const events = await eventService.getToday(userId);
  const response: ApiResponse<typeof events> = { success: true, data: events };
  res.json(response);
});

router.get("/upcoming", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const events = await eventService.getUpcoming(userId);
  const response: ApiResponse<typeof events> = { success: true, data: events };
  res.json(response);
});

router.get("/past", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const events = await eventService.getPast(userId);
  const response: ApiResponse<typeof events> = { success: true, data: events };
  res.json(response);
});

router.post(
  "/",
  validate(createEventSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const event = await eventService.create(userId, req.body);
    const response: ApiResponse<typeof event> = { success: true, data: event };
    res.status(201).json(response);
  }
);

router.get("/:id", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const event = await eventService.getById(userId, id);
  const response: ApiResponse<typeof event> = { success: true, data: event };
  res.json(response);
});

router.delete("/:id", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const result = await eventService.delete(userId, id);
  const response: ApiResponse<typeof result> = { success: true, data: result };
  res.json(response);
});

export default router;
