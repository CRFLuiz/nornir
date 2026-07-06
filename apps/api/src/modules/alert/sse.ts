import { Router, Request, Response } from "express";
import { alertService } from "./service";

export const alertSseRouter = Router();

const clients = new Map<string, Set<Response>>();

export function sendAlertToUser(userId: string, alert: unknown) {
  const userClients = clients.get(userId);
  if (!userClients) return;

  const data = JSON.stringify(alert);
  for (const client of userClients) {
    client.write(`data: ${data}\n\n`);
  }
}

alertSseRouter.get("/stream", (req: Request, res: Response) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": "*",
  });

  res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);

  if (!clients.has(userId)) {
    clients.set(userId, new Set());
  }
  clients.get(userId)!.add(res);

  req.on("close", () => {
    const userClients = clients.get(userId);
    if (userClients) {
      userClients.delete(res);
      if (userClients.size === 0) {
        clients.delete(userId);
      }
    }
  });
});

alertSseRouter.get("/count", async (req: Request, res: Response) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const count = await alertService.getUnreadCount(userId);
  res.json({ success: true, data: { count } });
});