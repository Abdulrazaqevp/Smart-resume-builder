import express from "express";
import mongoose from "mongoose";
import Resume from "../models/Resume.js";
import adminAuth from "../middleware/adminAuth.js";

// Admin-only. Users save via /api/my-resumes (login required).
const router = express.Router();
router.use(adminAuth);

router.get("/", async (req, res) => {
  try {
    const list = await Resume.find().sort({ createdAt: -1 }).limit(500);
    res.json({ ok: true, list });
  } catch (err) {
    console.error("Admin list failed:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true, resume });
  } catch (err) {
    console.error("Admin get failed:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
    await Resume.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    console.error("Admin delete failed:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
