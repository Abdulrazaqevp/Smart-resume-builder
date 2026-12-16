import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const required = ["MONGO_URL", "GROQ_API_KEY", "GOOGLE_CLIENT_ID", "JWT_SECRET"];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters.");
  process.exit(1);
}
if (!process.env.ADMIN_KEY) {
  console.warn("ADMIN_KEY not set: admin routes are disabled.");
}

const isProd = process.env.NODE_ENV === "production";

const origins = (process.env.CLIENT_ORIGIN || (isProd ? "" : "http://localhost:5173"))
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

if (isProd && origins.length === 0) {
  console.error("CLIENT_ORIGIN must be set in production.");
  process.exit(1);
}

export const config = {
  port: process.env.PORT || 4000,
  mongoUrl: process.env.MONGO_URL,
  groqKey: process.env.GROQ_API_KEY,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  jwtSecret: process.env.JWT_SECRET,
  adminKey: process.env.ADMIN_KEY || "",
  clientOrigins: origins,
  maxResumesPerUser: Number(process.env.MAX_RESUMES_PER_USER) || 50,
};
