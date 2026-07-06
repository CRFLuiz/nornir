import { Router, Request, Response } from "express";
import { ApiResponse } from "@repo/shared";
import { alertService } from "./service";

const router = Router();

const getUserId = (req: Request): string | null => {
  const id = req.headers["x-user-id"];
  return typeof id === "string" ? id : null;
};

router.get("/", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const unreadOnly = req.query.unread === "true";
  const alerts = await alertService.list(userId, unreadOnly);
  const response: ApiResponse<typeof alerts> = {
    success: true,
    data: alerts,
  };
  res.json(response);
});

router.get("/unread-count", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const count = await alertService.getUnreadCount(userId);
  const response: ApiResponse<{ count: number }> = {
    success: true,
    data: { count },
  };
  res.json(response);
});

router.post("/:id/read", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const id = String(req.params.id);
  const alert = await alertService.markAsRead(userId, id);
  const response: ApiResponse<typeof alert> = {
    success: true,
    data: alert,
  };
  res.json(response);
});

router.post("/read-all", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const result = await alertService.markAllAsRead(userId);
  const response: ApiResponse<typeof result> = {
    success: true,
    data: result,
  };
  res.json(response);
});

export default router;
