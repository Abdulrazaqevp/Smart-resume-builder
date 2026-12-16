import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const make = (windowMin, max, message, keyGenerator) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
    ...(keyGenerator ? { keyGenerator } : {}),
  });

const byUser = (req) => (req.userId ? `u:${req.userId}` : ipKeyGenerator(req.ip));

export const globalLimiter = make(15, 600, "Too many requests. Try again later.");
export const authLimiter = make(15, 30, "Too many login attempts. Try again later.");
// user limiters run after requireAuth so they key on userId
export const loadLimiter = make(15, 300, "Too many load requests. Slow down.", byUser);
export const saveLimiter = make(15, 60, "Too many save requests. Slow down.", byUser);
export const aiLimiter = make(60, 30, "AI limit reached (30/hour). Try again later.", byUser);
