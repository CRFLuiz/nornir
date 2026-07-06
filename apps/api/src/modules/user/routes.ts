import { Router, Request, Response } from "express";
import { z } from "zod";
import { ApiResponse } from "@repo/shared";
import { validate } from "../../middleware/validate";
import { userService } from "./service";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

router.post(
  "/register",
  validate(registerSchema),
  async (req: Request, res: Response) => {
    const { email, password, name } = req.body;
    // TODO: hash password with bcrypt
    const passwordHash = password; // placeholder
    const result = await userService.register(email, passwordHash, name);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.status(201).json(response);
  }
);

router.post(
  "/login",
  validate(loginSchema),
  async (req: Request, res: Response) => {
    const { email, password } = req.body;
    // TODO: verify password with bcrypt
    const result = await userService.login(email, password);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
    };
    res.json(response);
  }
);

router.get("/me", async (req: Request, res: Response) => {
  // TODO: extract userId from JWT middleware
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const user = await userService.getById(userId);
  const response: ApiResponse<typeof user> = { success: true, data: user };
  res.json(response);
});

export default router;
