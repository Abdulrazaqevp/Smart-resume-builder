export const DEFAULT_RESUME = {
  name: "",
  contact: { email: "", phone: "", location: "", linkedin: "" },
  summary: "",
  skills: [],
  experience: [],
  education: [],
};

export const DEFAULT_SECTIONS = [
  { id: "summary", label: "Summary", enabled: true },
  { id: "skills", label: "Skills", enabled: true },
  { id: "experience", label: "Experience", enabled: true },
  { id: "education", label: "Education", enabled: true },
];

export const TEMPLATES = ["modern", "minimal", "corporate", "custom"];

const s = (v) => (typeof v === "string" ? v : "");
const list = (v) => (Array.isArray(v) ? v : []);

// Accepts anything (cloud doc, old draft, corrupt data) and returns a safe resume object.
export function normalizeResume(r) {
  const x = r && typeof r === "object" ? r : {};
  const c = x.contact && typeof x.contact === "object" ? x.contact : {};
  return {
    name: s(x.name),
    contact: { email: s(c.email), phone: s(c.phone), location: s(c.location), linkedin: s(c.linkedin) },
    summary: s(x.summary),
    skills: list(x.skills).map(s),
    experience: list(x.experience).map((e) => ({
      company: s(e?.company),
      title: s(e?.title),
      startDate: s(e?.startDate),
      endDate: s(e?.endDate),
      bullets: list(e?.bullets).map(s),
    })),
    education: list(x.education).map((e) => ({ degree: s(e?.degree), school: s(e?.school) })),
  };
}

// Keeps stored order; appends any section missing from storage so none disappears.
export function normalizeSections(input) {
  const stored = list(input).filter((x) => x && DEFAULT_SECTIONS.some((d) => d.id === x.id));
  const seen = new Set();
  const out = [];
  for (const x of stored) {
    if (seen.has(x.id)) continue;
    seen.add(x.id);
    const base = DEFAULT_SECTIONS.find((d) => d.id === x.id);
    out.push({ id: x.id, label: s(x.label) || base.label, enabled: x.enabled !== false });
  }
  for (const d of DEFAULT_SECTIONS) if (!seen.has(d.id)) out.push({ ...d });
  return out;
}

export const normalizeTemplate = (t) => (TEMPLATES.includes(t) ? t : "modern");

export const snapshotOf = (resume, sections, template) =>
  JSON.stringify({ resume, sections, template });

export const BLANK_SNAPSHOT = snapshotOf(DEFAULT_RESUME, DEFAULT_SECTIONS, "modern");
