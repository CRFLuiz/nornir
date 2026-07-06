import { Router, Request, Response } from "express";
import { ApiResponse } from "@repo/shared";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  const response: ApiResponse<{ status: string; timestamp: string }> = {
    success: true,
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  };
  res.json(response);
});

export default router;
