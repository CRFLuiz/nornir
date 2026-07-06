import { Router, Request, Response } from "express";
import { ApiResponse } from "@repo/shared";
import { integrationService } from "./service";
import { nangoService } from "./nango-service";
import { isValidProvider } from "../../config/nango";

const router = Router();

const getUserId = (req: Request): string | null => {
  const id = req.headers["x-user-id"];
  return typeof id === "string" ? id : null;
};

const getParam = (req: Request, name: string): string =>
  String(req.params[name]);

router.get("/", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const integrations = await integrationService.list(userId);
  const response: ApiResponse<typeof integrations> = {
    success: true,
    data: integrations,
  };
  res.json(response);
});

router.get("/:provider/connect", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const provider = getParam(req, "provider");
  if (!isValidProvider(provider)) {
    return res
      .status(400)
      .json({ success: false, error: "Invalid provider" });
  }

  try {
    const result = await nangoService.createSession(userId, provider);
    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  } catch (e: any) {
    const response: ApiResponse<null> = {
      success: false,
      error: e.message,
    };
    res.status(500).json(response);
  }
});

router.post("/:provider/disconnect", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const provider = getParam(req, "provider");
  if (!isValidProvider(provider)) {
    return res
      .status(400)
      .json({ success: false, error: "Invalid provider" });
  }

  const result = await integrationService.disconnect(userId, provider);
  const response: ApiResponse<typeof result> = {
    success: true,
    data: result,
  };
  res.json(response);
});

router.post("/:provider/sync", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const provider = getParam(req, "provider");
  if (!isValidProvider(provider)) {
    return res
      .status(400)
      .json({ success: false, error: "Invalid provider" });
  }

  try {
    let result;
    switch (provider) {
      case "gmail":
        result = await nangoService.syncGmailEvents(userId);
        break;
      case "google_calendar":
        result = await nangoService.syncCalendarEvents(userId);
        break;
      case "slack":
        result = await nangoService.syncSlackConversations(userId);
        break;
    }
    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  } catch (e: any) {
    const response: ApiResponse<null> = {
      success: false,
      error: e.message,
    };
    res.status(500).json(response);
  }
});

router.post("/sync-all", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  try {
    const result = await nangoService.syncAll(userId);
    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  } catch (e: any) {
    const response: ApiResponse<null> = {
      success: false,
      error: e.message,
    };
    res.status(500).json(response);
  }
});

router.post("/webhook/:provider", async (req: Request, res: Response) => {
  const provider = getParam(req, "provider");
  if (!isValidProvider(provider)) {
    return res
      .status(400)
      .json({ success: false, error: "Invalid provider" });
  }

  try {
    const { connectionId, endUserId } = req.body;

    if (!endUserId || !connectionId) {
      return res
        .status(400)
        .json({ success: false, error: "Missing connection info" });
    }

    await nangoService.handleConnection(endUserId, provider, connectionId);

    const response: ApiResponse<{ received: boolean }> = {
      success: true,
      data: { received: true },
    };
    res.json(response);
  } catch (e: any) {
    const response: ApiResponse<null> = {
      success: false,
      error: e.message,
    };
    res.status(500).json(response);
  }
});

export default router;