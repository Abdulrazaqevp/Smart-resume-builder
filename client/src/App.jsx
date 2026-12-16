import React, { useState, useEffect, useRef, useCallback } from "react";
import ResumeForm from "./components/ResumeForm";
import Preview from "./components/Preview";
import SuggestionsPanel from "./components/SuggestionsPanel";
import { api, errorMessage } from "./lib/api";
import { useAuth } from "./context/AuthContext";
import AuthBar from "./components/AuthBar";
import Dashboard from "./components/Dashboard";
import { loadDraft, saveDraft } from "./lib/drafts";
import {
  BLANK_SNAPSHOT,
  DEFAULT_RESUME,
  DEFAULT_SECTIONS,
  normalizeResume,
  normalizeSections,
  normalizeTemplate,
  snapshotOf,
} from "./lib/resumeState";
import { DragDropContext } from "@hello-pangea/dnd";
import { FaGithub, FaLinkedin, FaInstagram, FaBug } from "react-icons/fa";
import { motion } from "framer-motion";
import { notify } from "./lib/notifications";

export default function App() {
  const { user } = useAuth();

  // Restore unsaved work from this browser (runs once)
  const [initial] = useState(() => {
    const d = loadDraft();
    const resume = normalizeResume(d?.resume);
    const sections = normalizeSections(d?.sections);
    const template = normalizeTemplate(d?.template);
    return {
      restored: !!d && snapshotOf(resume, sections, template) !== BLANK_SNAPSHOT,
      resume,
      sections,
      template,
      resumeId: typeof d?.resumeId === "string" ? d.resumeId : null,
      ownerId: typeof d?.ownerId === "string" ? d.ownerId : null,
      title: typeof d?.title === "string" ? d.title : "",
      synced: typeof d?.synced === "string" ? d.synced : null,
    };
  });

  const [resume, setResume] = useState(initial.resume);
  const [sections, setSections] = useState(initial.sections);
  const [template, setTemplate] = useState(initial.template);

  // cloud link: which saved resume this draft belongs to, who owns it,
  // and the snapshot that matches what is stored in the cloud
  const [resumeId, setResumeId] = useState(initial.resumeId);
  const [ownerId, setOwnerId] = useState(initial.ownerId);
  const [title, setTitle] = useState(initial.title);
  const [synced, setSynced] = useState(initial.synced);

  const [suggestions, setSuggestions] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [dashOpen, setDashOpen] = useState(false);
  const saving = useRef(false);

  const snapshot = snapshotOf(resume, sections, template);
  const hasContent = snapshot !== BLANK_SNAPSHOT;
  const dirty = resumeId ? snapshot !== synced : hasContent;

  // ============================================================
  // DRAFT AUTO-SAVE (localStorage)
  // ============================================================
  const latest = useRef(null);
  latest.current = { resume, sections, template, resumeId, ownerId, title, synced };
  const warnedStorage = useRef(false);

  const persistDraft = useCallback(() => {
    if (!saveDraft(latest.current) && !warnedStorage.current) {
      warnedStorage.current = true;
      notify.warning("Draft couldn't be stored in this browser (storage full or blocked).", "Auto-save off");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(persistDraft, 400);
    return () => clearTimeout(t);
  }, [resume, sections, template, resumeId, ownerId, title, synced, persistDraft]);

  useEffect(() => {
    window.addEventListener("pagehide", persistDraft);
    window.addEventListener("beforeunload", persistDraft);
    return () => {
      window.removeEventListener("pagehide", persistDraft);
      window.removeEventListener("beforeunload", persistDraft);
    };
  }, [persistDraft]);

  useEffect(() => {
    if (initial.restored) notify.info("Your unsaved draft was restored.", "Draft restored");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A different account logged in: the draft keeps its content but detaches from the old owner's cloud copy
  useEffect(() => {
    if (user && resumeId && ownerId && ownerId !== user.id) {
      setResumeId(null);
      setOwnerId(null);
      setSynced(null);
      setTitle("");
    }
  }, [user, resumeId, ownerId]);

  const confirmDiscard = async () => {
    if (!dirty) return true;
    const r = await notify.modal({
      icon: "warning",
      title: "Discard unsaved changes?",
      text: "The current draft has changes that are not saved to the cloud.",
      showCancelButton: true,
      confirmButtonText: "Discard",
      confirmButtonColor: "#dc2626",
    });
    return r.isConfirmed;
  };

  const startNew = async () => {
    if (!(await confirmDiscard())) return;
    setResume(normalizeResume(DEFAULT_RESUME));
    setSections(DEFAULT_SECTIONS.map((x) => ({ ...x })));
    setTemplate("modern");
    setResumeId(null);
    setOwnerId(null);
    setTitle("");
    setSynced(null);
    setSuggestions(null);
    setMatchResult(null);
  };

  const openResume = async (id) => {
    if (id === resumeId && !dirty) return true;
    if (!(await confirmDiscard())) return false;
    try {
      const res = await api.get(`/api/my-resumes/${id}`);
      const doc = res.data.resume;
      const r = normalizeResume(doc);
      const sec = normalizeSections(doc.sections);
      const tpl = normalizeTemplate(doc.template);
      setResume(r);
      setSections(sec);
      setTemplate(tpl);
      setResumeId(doc._id);
      setOwnerId(user?.id ?? null);
      setTitle(doc.title || "");
      setSynced(snapshotOf(r, sec, tpl));
      setSuggestions(null);
      setMatchResult(null);
      return true;
    } catch (err) {
      notify.error(errorMessage(err, "Couldn't open the resume."), "Open failed");
      return false;
    }
  };

  const handleDeleted = (id) => {
    if (id !== resumeId) return;
    setResumeId(null);
    setOwnerId(null);
    setSynced(null);
    setTitle("");
  };

  // ============================================================
  // DRAG–DROP SORTING
  // ============================================================
  const handleDragEnd = (result) => {
  if (!result.destination) return;

  const { source, destination, type } = result;

  // SECTION REORDER
  if (type === "sections") {
    const updated = [...sections];
    const [moved] = updated.splice(source.index, 1);
    updated.splice(destination.index, 0, moved);
    setSections(updated);
    return;
  }

  // EXISTING SKILLS / EXPERIENCE LOGIC
  const updated = [...resume[type]];
  const [moved] = updated.splice(source.index, 1);
  updated.splice(destination.index, 0, moved);

  setResume((prev) => ({ ...prev, [type]: updated }));
};


  // ============================================================
  // SAVE RESUME (cloud, login required)
  // ============================================================
  const saveToServer = async () => {
    if (!user) {
      notify.info("Log in with Google to save to the cloud. Your draft stays in this browser.", "Login required");
      return;
    }
    if (saving.current) return;
    saving.current = true;
    try {
      let t = title;
      if (!resumeId) {
        const r = await notify.modal({
          title: "Name this resume",
          input: "text",
          inputValue: resume.name ? `${resume.name} resume` : "My resume",
          inputAttributes: { maxlength: 100 },
          showCancelButton: true,
          confirmButtonText: "Save",
        });
        if (!r.isConfirmed) return;
        t = (r.value || "").trim() || "Untitled resume";
      }

      const snap = snapshot; // state at click time; later edits stay "unsaved"
      const payload = { ...resume, title: t || "Untitled resume", template, sections };

      let res;
      if (resumeId) {
        try {
          res = await api.put(`/api/my-resumes/${resumeId}`, payload);
        } catch (err) {
          if (err.response?.status !== 404) throw err;
          res = await api.post("/api/my-resumes", payload); // cloud copy was deleted: recreate
        }
      } else {
        res = await api.post("/api/my-resumes", payload);
      }

      setResumeId(res.data.resume._id);
      setOwnerId(user.id);
      setTitle(payload.title);
      setSynced(snap);
      notify.success("Resume saved to your account.", "Saved");
    } catch (error) {
      console.error("Save error:", error.response?.status, error.response?.data || error.message);
      notify.error(errorMessage(error, "We couldn't save the resume right now."), "Save failed");
    } finally {
      saving.current = false;
    }
  };

  // ============================================================
  // AI SUGGESTIONS (login required)
  // ============================================================
  const requireLoginForAI = () => {
    if (user) return false;
    notify.warning("Log in with Google to use AI suggestions and ATS match.", "Login required");
    return true;
  };

  const getSuggestions = async () => {
    if (requireLoginForAI()) return;
    try {
      const response = await api.post("/api/suggest", { resume });
      setSuggestions(response.data.result);
      notify.success("AI suggestions are ready to review.", "Suggestions ready");
    } catch (error) {
      console.error(error);
      notify.error(errorMessage(error, "AI suggestions couldn't be generated."), "Suggestion failed");
    }
  };

  // ============================================================
  // ATS MATCH (login required)
  // ============================================================
  const matchResume = async (jobDescription) => {
    if (requireLoginForAI()) return;
    try {
      const response = await api.post("/api/match", { resume, jobDescription });
      setMatchResult(response.data.result);
      notify.success("ATS analysis completed.", "Match complete");
    } catch (err) {
      console.error("ATS Match Error:", err);
      notify.error(errorMessage(err, "ATS match couldn't be completed."), "Match failed");
    }
  };

  // ============================================================
  // FOOTER COMPONENT
  // ============================================================
  const Footer = () => (
    <motion.footer
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="
        mt-14 py-8 text-center rounded-xl
        bg-white/5 backdrop-blur-xl 
        border border-white/10 shadow-inner
      "
    >
      <h3 className="text-blue-100 font-semibold text-lg tracking-wide">
        Smart Resume Builder — Beta Release
      </h3>

      <p className="text-blue-200/80 text-sm mt-1">
        © {new Date().getFullYear()} Abdul Razaqe vallippadan.All rights reserved.
      </p>

      <p className="text-blue-300/70 text-xs mt-2 max-w-lg mx-auto leading-relaxed">
        The platform is under active development.  
        AI features, ATS scoring, and export tools may behave inconsistently.
      </p>

      {/* SOCIAL ICONS */}
      <div className="flex justify-center gap-6 mt-4 text-blue-100 text-2xl">
        <a href="https://www.linkedin.com/in/abdul-razaqe-vp/" target="_blank" className="hover:text-blue-400 transition">
          <FaLinkedin />
        </a>
        <a href="https://github.com/Abdulrazaqevp" target="_blank" className="hover:text-blue-400 transition">
          <FaGithub />
        </a>
        <a href="https://www.instagram.com/itsme_razaqe/" target="_blank" className="hover:text-pink-400 transition">
          <FaInstagram />
        </a>
        <a
          href="https://github.com/Abdulrazaqevp/smart-resume-full/issues"
          target="_blank"
          className="hover:text-red-400 transition"
          title="Report an Issue"
        >
          <FaBug />
        </a>
      </div>
    </motion.footer>
  );

  // ============================================================
  // UI LAYOUT
  // ============================================================
  return (
    <div
      className="min-h-screen p-6 
      bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#0f172a] 
      text-white transition-all duration-700"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex-1 min-w-[200px] flex items-center gap-3 text-sm text-blue-200/80">
          <button
            onClick={startNew}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-blue-100 border border-white/10"
          >
            + New
          </button>
          <span>
            {user && resumeId && !dirty && "✓ Saved to cloud"}
            {user && resumeId && dirty && "Unsaved changes · draft kept in this browser"}
            {!(user && resumeId) && hasContent && (user ? "Draft saved in this browser" : "Draft saved in this browser · log in to save to cloud")}
          </span>
        </div>
        <h1 className="text-3xl font-bold text-blue-100 text-center tracking-tight drop-shadow">
          Smart Resume Builder
        </h1>
        <div className="flex-1 min-w-[200px] flex justify-end">
          <AuthBar onOpenDashboard={() => setDashOpen(true)} />
        </div>
      </div>

      <Dashboard
        open={dashOpen}
        onClose={() => setDashOpen(false)}
        currentId={resumeId}
        onOpenResume={openResume}
        onDeleted={handleDeleted}
      />

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-12 gap-6">

          {/* ============ LEFT PANEL ============ */}
          <div className="col-span-12 md:col-span-3 backdrop-blur-xl bg-white/5 border border-white/10 
                          text-white shadow-2xl rounded-2xl p-5 h-[85vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4 text-blue-300">Resume Editor</h2>

            <ResumeForm
  resume={resume}
  setResume={setResume}
  sections={sections}
  setSections={setSections}
  template={template}
  getSuggestions={getSuggestions}
  saveToServer={saveToServer}
/>

          </div>

          {/* ============ PREVIEW PANEL ============ */}
          <div className="col-span-12 md:col-span-6 rounded-2xl p-5 backdrop-blur-xl bg-white/5 
                          border border-white/10 shadow-2xl h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-blue-300">Preview</h2>

              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg
                           bg-[#1e293b] text-white border border-white/20 shadow
                           focus:ring-2 focus:ring-blue-400 transition"
              >
                <option value="modern">Modern</option>
                <option value="minimal">Minimal ATS</option>
                <option value="corporate">Corporate</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <Preview resume={resume} template={template} sections={sections}/>

          </div>

          {/* ============ RIGHT PANEL (AI + ATS) ============ */}
          <div className="col-span-12 md:col-span-3 backdrop-blur-xl bg-white/5 border border-white/10 
                          text-white shadow-2xl rounded-2xl p-5 h-[85vh] overflow-y-auto">
            <SuggestionsPanel
              suggestions={suggestions}
              matchResult={matchResult}
              matchResume={matchResume}
              applySuggestion={(patch, options = {}) => {
                if (patch.summary) {
                  setResume((r) => ({ ...r, summary: patch.summary }));
                  if (!options.silent) {
                    notify.success("Summary applied to the resume.", "Summary updated");
                  }
                }
                if (patch.improvedBullets) {
                  if (!options.silent) {
                    notify.bulletMappingNeeded();
                  }
                }
              }}
            />
          </div>

        </div>
      </DragDropContext>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}


