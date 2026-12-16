import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api";
import { notify } from "../lib/notifications";

const fmt = (d) => {
  const t = new Date(d);
  return isNaN(t) ? "" : t.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

export default function Dashboard({ open, onClose, currentId, onOpenResume, onDeleted }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/my-resumes");
      setList(res.data.list);
    } catch (err) {
      setError(errorMessage(err, "Couldn't load your resumes."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleOpen = async (id) => {
    setBusyId(id);
    const ok = await onOpenResume(id);
    setBusyId(null);
    if (ok) onClose();
  };

  const handleDelete = async (item) => {
    const r = await notify.modal({
      icon: "warning",
      title: "Delete this resume?",
      text: `"${item.title || "Untitled resume"}" will be permanently deleted.`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
    });
    if (!r.isConfirmed) return;
    setBusyId(item._id);
    try {
      await api.delete(`/api/my-resumes/${item._id}`);
      setList((l) => l.filter((x) => x._id !== item._id));
      onDeleted(item._id);
      notify.success("Resume deleted.", "Deleted");
    } catch (err) {
      notify.error(errorMessage(err, "Couldn't delete the resume."), "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl bg-[#0f172a] border border-white/10 shadow-2xl text-white">
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h2 className="text-xl font-semibold text-blue-200">My Resumes</h2>
          <button onClick={onClose} className="text-blue-200 hover:text-white text-2xl leading-none" aria-label="Close">
            ×
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {loading && <p className="text-blue-200/80">Loading…</p>}
          {!loading && error && (
            <div>
              <p className="text-red-300 mb-3">{error}</p>
              <button onClick={load} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700">
                Retry
              </button>
            </div>
          )}
          {!loading && !error && list.length === 0 && (
            <p className="text-blue-200/80">No saved resumes yet. Build one and press Save Resume.</p>
          )}
          <ul className="space-y-3">
            {list.map((item) => (
              <li
                key={item._id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {item.title || "Untitled resume"}
                    {item._id === currentId && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                        open
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-blue-200/70">Updated {fmt(item.updatedAt)}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    disabled={busyId === item._id}
                    onClick={() => handleOpen(item._id)}
                    className="px-3 py-1.5 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                  >
                    Open
                  </button>
                  <button
                    disabled={busyId === item._id}
                    onClick={() => handleDelete(item)}
                    className="px-3 py-1.5 text-sm rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
