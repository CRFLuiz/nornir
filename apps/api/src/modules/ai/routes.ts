import { Router, Request, Response } from "express";
import { ApiResponse } from "@repo/shared";
import { emailAnalysisGraph } from "./graphs/email-analysis";
import { alertGenerationGraph } from "./graphs/alert-generation";
import { conflictDetectionGraph } from "./graphs/conflict-detection";
import { prisma } from "../../config/prisma";
import { z } from "zod";
import { validate } from "../../middleware/validate";

const router = Router();

const getUserId = (req: Request): string | null => {
  const id = req.headers["x-user-id"];
  return typeof id === "string" ? id : null;
};

const analyzeEmailSchema = z.object({
  email: z.object({
    id: z.string(),
    from: z.string(),
    subject: z.string(),
    body: z.string(),
    date: z.string(),
  }),
});

const generateAlertSchema = z.object({
  eventId: z.string(),
});

const detectConflictsSchema = z.object({
  date: z.string(),
});

router.post(
  "/analyze-email",
  validate(analyzeEmailSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    try {
      const result = await emailAnalysisGraph.invoke({
        email: req.body.email,
        classification: null,
        temporalDimension: null,
        error: null,
      });

      if (result.classification?.is_event && result.temporalDimension) {
        await prisma.event.create({
          data: {
            userId,
            externalId: req.body.email.id,
            title:
              result.classification.title ?? req.body.email.subject,
            description: result.classification.description,
            startTime: result.classification.date
              ? new Date(result.classification.date)
              : new Date(),
            source: "GMAIL",
            temporalDimension: result.temporalDimension as any,
            priority: (result.classification.priority ?? "MEDIUM").toUpperCase() as any,
            metadata: {
              emailFrom: req.body.email.from,
              originalSubject: req.body.email.subject,
            },
          },
        });
      }

      const response: ApiResponse<typeof result.classification> = {
        success: true,
        data: result.classification,
      };
      res.json(response);
    } catch (e: any) {
      const response: ApiResponse<null> = {
        success: false,
        error: e.message,
      };
      res.status(500).json(response);
    }
  }
);

router.post(
  "/generate-alert",
  validate(generateAlertSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    try {
      const event = await prisma.event.findFirst({
        where: { id: req.body.eventId, userId },
      });
      if (!event) {
        return res
          .status(404)
          .json({ success: false, error: "Event not found" });
      }

      const result = await alertGenerationGraph.invoke({
        userId,
        event: {
          id: event.id,
          title: event.title,
          description: event.description,
          startTime: event.startTime,
          endTime: event.endTime,
          priority: event.priority,
          temporalDimension: event.temporalDimension,
        },
        upcomingEvents: [],
        alert: null,
        savedAlertId: null,
      });

      const response: ApiResponse<{
        alert_generated: boolean;
        alert_id: string | null;
      }> = {
        success: true,
        data: {
          alert_generated: result.alert?.should_alert ?? false,
          alert_id: result.savedAlertId,
        },
      };
      res.json(response);
    } catch (e: any) {
      const response: ApiResponse<null> = {
        success: false,
        error: e.message,
      };
      res.status(500).json(response);
    }
  }
);

router.post(
  "/detect-conflicts",
  validate(detectConflictsSchema),
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    try {
      const result = await conflictDetectionGraph.invoke({
        userId,
        date: req.body.date,
        events: [],
        analysis: null,
      });

      const response: ApiResponse<typeof result.analysis> = {
        success: true,
        data: result.analysis,
      };
      res.json(response);
    } catch (e: any) {
      const response: ApiResponse<null> = {
        success: false,
        error: e.message,
      };
      res.status(500).json(response);
    }
  }
);

export default router;