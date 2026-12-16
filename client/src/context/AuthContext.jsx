import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { googleLogout } from "@react-oauth/google";
import { api, tokenStore } from "../lib/api";
import { notify } from "../lib/notifications";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!tokenStore.get());

  // Validate stored token on load
  useEffect(() => {
    if (!tokenStore.get()) return;
    let alive = true;
    api
      .get("/api/auth/me")
      .then((r) => alive && setUser(r.data.user))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // Token rejected by server mid-session
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      notify.warning("Your session expired. Log in again to save or use AI.", "Logged out");
    };
    window.addEventListener("srb:unauthorized", onExpired);
    return () => window.removeEventListener("srb:unauthorized", onExpired);
  }, []);

  const login = useCallback(async (credential) => {
    const res = await api.post("/api/auth/google", { credential });
    tokenStore.set(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    googleLogout();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
