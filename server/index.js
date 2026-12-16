import { config } from "./config.js"; // must be first: loads + validates env
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import authRoutes from "./routes/auth.js";
import resumeRoutes from "./routes/resumes.js";
import myResumeRoutes from "./routes/myResumes.js";
import suggestRoutes from "./routes/suggest.js";
import matchRoutes from "./routes/match.js";
import { globalLimiter, authLimiter } from "./middleware/rateLimits.js";

const app = express();
app.set("trust proxy", 1); // Render sits behind one proxy: real client IP for rate limits
app.disable("x-powered-by");

app.use(
  cors({
    origin(origin, cb) {
      // no Origin = non-browser client (health checks, curl)
      if (!origin || config.clientOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-admin-key"],
  })
);
app.use(express.json({ limit: "200kb" }));
app.use(globalLimiter);

app.get("/", (req, res) => res.send("API is running"));

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/my-resumes", myResumeRoutes);
app.use("/api/suggest", suggestRoutes);
app.use("/api/match", matchRoutes);
app.use("/api/resumes", resumeRoutes); // admin only

// JSON error handler (bad JSON, payload too large)
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Payload too large" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  console.error("Unhandled:", err.message);
  res.status(500).json({ error: "Server error" });
});

mongoose
  .connect(config.mongoUrl)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Mongo Error:", err.message));

app.listen(config.port, () => console.log("Server running on port", config.port));
