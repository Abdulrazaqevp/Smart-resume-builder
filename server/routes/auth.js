import express from "express";
import { OAuth2Client } from "google-auth-library";
import { config } from "../config.js";
import User from "../models/User.js";
import requireAuth, { signToken } from "../middleware/auth.js";

const router = express.Router();
export const googleClient = new OAuth2Client(config.googleClientId);

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, picture: u.picture });

router.post("/google", async (req, res) => {
  const { credential } = req.body || {};
  if (typeof credential !== "string" || credential.length > 4096) {
    return res.status(400).json({ error: "Missing credential" });
  }
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: config.googleClientId,
    });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email || !p.email_verified) {
      return res.status(401).json({ error: "Google account email not verified" });
    }
    const user = await User.findOneAndUpdate(
      { googleId: p.sub },
      { $set: { email: p.email, name: p.name || p.email, picture: p.picture || "" } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    console.error("Google auth failed:", err.message);
    res.status(401).json({ error: "Google sign-in failed" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ error: "Account not found" });
    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Auth me failed:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
