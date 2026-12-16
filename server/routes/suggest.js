import express from "express";
import { groq, GROQ_MODEL } from "../lib/groq.js";
import requireAuth from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimits.js";

const router = express.Router();

router.post("/", requireAuth, aiLimiter, async (req, res) => {
  const { resume } = req.body || {};
  if (!resume || typeof resume !== "object" || Array.isArray(resume)) {
    return res.status(400).json({ error: "Invalid resume" });
  }
  try {
    const prompt = `
Return ONLY valid JSON.
Without any text, markdown, or explanation.

JSON Format:
{
  "summary": "",
  "tips": [],
  "improvedBullets": []
}

Resume Data:
${JSON.stringify(resume, null, 2)}
`;

    const ai = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    });

    let content = (ai.choices[0].message.content || "").trim();
    content = content.replace(/```json/g, "").replace(/```/g, "").trim();

    res.json({ result: JSON.parse(content) });
  } catch (err) {
    console.error("Suggest error:", err.message);
    res.status(500).json({ error: "Suggest failed" });
  }
});

export default router;
