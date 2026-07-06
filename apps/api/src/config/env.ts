import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  API_PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().default("7d"),
  OPENROUTER_API_KEY: z.string().optional(),
  NANGO_SECRET_KEY: z.string().optional(),
  NANGO_PUBLIC_KEY: z.string().optional(),
  NANGO_SERVER_URL: z.string().default("https://api.nango.dev"),
});

export const env = envSchema.parse(process.env);
