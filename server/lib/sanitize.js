const SECTION_IDS = ["summary", "skills", "experience", "education"];
const TEMPLATES = ["modern", "minimal", "corporate", "custom"];

const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function sanitizeResume(input) {
  const b = input && typeof input === "object" ? input : {};
  const c = b.contact && typeof b.contact === "object" ? b.contact : {};

  const out = {
    name: str(b.name, 120),
    contact: {
      email: str(c.email, 200),
      phone: str(c.phone, 50),
      location: str(c.location, 200),
      linkedin: str(c.linkedin, 300),
    },
    summary: str(b.summary, 3000),
    skills: arr(b.skills, 100).map((s) => str(s, 80)).filter(Boolean),
    experience: arr(b.experience, 30).map((e) => {
      const x = e && typeof e === "object" ? e : {};
      return {
        title: str(x.title, 150),
        company: str(x.company, 150),
        startDate: str(x.startDate, 40),
        endDate: str(x.endDate, 40),
        bullets: arr(x.bullets, 30).map((s) => str(s, 600)).filter(Boolean),
      };
    }),
    education: arr(b.education, 20).map((e) => {
      const x = e && typeof e === "object" ? e : {};
      return { degree: str(x.degree, 200), school: str(x.school, 200) };
    }),
  };

  if ("title" in b) out.title = str(b.title, 100).trim() || "Untitled resume";
  if ("template" in b && TEMPLATES.includes(b.template)) out.template = b.template;

  if (Array.isArray(b.sections)) {
    const seen = new Set();
    out.sections = b.sections
      .filter((s) => s && SECTION_IDS.includes(s.id) && !seen.has(s.id) && seen.add(s.id))
      .map((s) => ({ id: s.id, label: str(s.label, 40) || s.id, enabled: s.enabled !== false }));
  }
  return out;
}
