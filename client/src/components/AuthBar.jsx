import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/api";
import { notify } from "../lib/notifications";

const hasGoogle = !!import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function AuthBar({ onOpenDashboard }) {
  const { user, loading, login, logout } = useAuth();

  if (loading) return <span className="text-sm text-blue-200/70">Checking login…</span>;

  if (!user) {
    if (!hasGoogle) {
      return <span className="text-xs text-amber-300">Login unavailable: VITE_GOOGLE_CLIENT_ID not set</span>;
    }
    return (
      <GoogleLogin
        theme="filled_blue"
        size="medium"
        shape="pill"
        onSuccess={async (res) => {
          try {
            const u = await login(res.credential);
            notify.success(`Welcome, ${u.name || u.email}.`, "Logged in");
          } catch (err) {
            notify.error(errorMessage(err, "Google login failed."), "Login failed");
          }
        }}
        onError={() => notify.error("Google login was cancelled or failed.", "Login failed")}
      />
    );
  }

  return (
    <div className="flex items-center gap-3">
      {user.picture && (
        <img
          src={user.picture}
          alt=""
          referrerPolicy="no-referrer"
          className="w-8 h-8 rounded-full border border-white/20"
        />
      )}
      <span className="hidden sm:block text-sm text-blue-100 max-w-[140px] truncate" title={user.email}>
        {user.name || user.email}
      </span>
      <button
        onClick={onOpenDashboard}
        className="px-3 py-1.5 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow"
      >
        My Resumes
      </button>
      <button
        onClick={logout}
        className="px-3 py-1.5 text-sm rounded-lg bg-white/10 hover:bg-white/20 text-blue-100 border border-white/10"
      >
        Logout
      </button>
    </div>
  );
}
