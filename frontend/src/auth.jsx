import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!localStorage.getItem("access")) {
        if (active) setReady(true);
        return;
      }
      try {
        const me = await api("/api/auth/me/");
        if (active) setUser(me);
      } catch {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const tokens = await api("/api/auth/login/", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    localStorage.setItem("access", tokens.access);
    localStorage.setItem("refresh", tokens.refresh);
    const me = await api("/api/auth/me/");
    setUser(me);
    return me;
  }

  async function register(payload) {
    await api("/api/auth/register/", { method: "POST", body: payload, auth: false });
    return login(payload.email, payload.password);
  }

  function logout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
