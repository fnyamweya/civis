import { config } from "dotenv";
import { z } from "zod";

config({ path: new URL("../../../../.env", import.meta.url) });

const ConfigSchema = z.object({
  nodeEnv: z.enum(["development", "test", "production"]).default("development"),
  port: z.coerce.number().int().positive().default(3000),
  logLevel: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
  databaseUrl: z.string().url(),
  redisUrl: z.string().url().optional(),
  jwtSecret: z.string().min(32),
  jwtExpiresIn: z.string().default("1h"),
  corsOrigins: z
    .string()
    .transform((s: string) => s.split(",").map((o: string) => o.trim()))
    .default("http://localhost:3000"),
  auditLogEnabled: z
    .string()
    .transform((s: string) => s === "true")
    .default("true"),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(): AppConfig {
  const result = ConfigSchema.safeParse({
    nodeEnv: process.env["NODE_ENV"],
    port: process.env["PORT"],
    logLevel: process.env["LOG_LEVEL"],
    databaseUrl: process.env["DATABASE_URL"],
    redisUrl: process.env["REDIS_URL"],
    jwtSecret: process.env["JWT_SECRET"],
    jwtExpiresIn: process.env["JWT_EXPIRES_IN"],
    corsOrigins: process.env["CORS_ORIGINS"],
    auditLogEnabled: process.env["AUDIT_LOG_ENABLED"],
  });

  if (!result.success) {
    console.error("Invalid configuration:", result.error.format());
    throw new Error("Invalid configuration");
  }

  return result.data;
}
