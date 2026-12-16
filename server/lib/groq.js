import Groq from "groq-sdk";
import { config } from "../config.js";

export const groq = new Groq({ apiKey: config.groqKey });
export const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
