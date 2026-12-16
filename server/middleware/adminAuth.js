import crypto from "crypto";
import { config } from "../config.js";

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export default function adminAuth(req, res, next) {
  const key = req.headers["x-admin-key"];
  if (!config.adminKey || typeof key !== "string" || !safeEqual(key, config.adminKey)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}
