import express from "express";
import mongoose from "mongoose";
import Resume from "../models/Resume.js";
import requireAuth from "../middleware/auth.js";
import { loadLimiter, saveLimiter } from "../middleware/rateLimits.js";
import { sanitizeResume } from "../lib/sanitize.js";
import { config } from "../config.js";

const router = express.Router();
router.use(requireAuth);

const validId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Resume not found" });
  }
  next();
};

const fail = (res, err, what) => {
  console.error(`${what} failed:`, err.message);
  res.status(500).json({ error: "Server error" });
};

// List (summary only)
router.get("/", loadLimiter, async (req, res) => {
  try {
    const list = await Resume.find({ owner: req.userId })
      .select("title name template updatedAt createdAt")
      .sort({ updatedAt: -1 })
      .limit(config.maxResumesPerUser)
      .lean();
    res.json({ ok: true, list });
  } catch (err) {
    fail(res, err, "List resumes");
  }
});

// Read one
router.get("/:id", loadLimiter, validId, async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, owner: req.userId }).lean();
    if (!resume) return res.status(404).json({ error: "Resume not found" });
    res.json({ ok: true, resume });
  } catch (err) {
    fail(res, err, "Get resume");
  }
});

// Create
router.post("/", saveLimiter, async (req, res) => {
  try {
    const count = await Resume.countDocuments({ owner: req.userId });
    if (count >= config.maxResumesPerUser) {
      return res.status(409).json({
        error: `Resume limit reached (${config.maxResumesPerUser}). Delete one first.`,
      });
    }
    const doc = await Resume.create({ ...sanitizeResume(req.body), owner: req.userId });
    res.status(201).json({ ok: true, resume: doc });
  } catch (err) {
    fail(res, err, "Create resume");
  }
});

// Update (owner only)
router.put("/:id", saveLimiter, validId, async (req, res) => {
  try {
    const doc = await Resume.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: sanitizeResume(req.body) },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: "Resume not found" });
    res.json({ ok: true, resume: doc });
  } catch (err) {
    fail(res, err, "Update resume");
  }
});

// Delete (owner only)
router.delete("/:id", saveLimiter, validId, async (req, res) => {
  try {
    const doc = await Resume.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!doc) return res.status(404).json({ error: "Resume not found" });
    res.json({ ok: true });
  } catch (err) {
    fail(res, err, "Delete resume");
  }
});

export default router;
