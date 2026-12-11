import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "../api.js";

const AuthContext = createContext(null);

// Keeps the current user and makes it available to the whole app
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while a saved token is being checked (right after a page refresh)
  const [checking, setChecking] = useState(Boolean(api.getToken()));

  const logout = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  // On start: if a token is saved, ask the server if it is still valid
  useEffect(() => {
    api.setUnauthorizedHandler(logout);
    if (!api.getToken()) return;
    api
      .fetchMe()
      .then(setUser)
      .catch(logout)
      .finally(() => setChecking(false));
  }, [logout]);

  async function login(email, password) {
    const { token, user } = await api.login(email, password);
    api.setToken(token);
    setUser(user);
  }

  async function register(name, email, password) {
    const { token, user } = await api.register(name, email, password);
    api.setToken(token);
    setUser(user);
  }

  return (
    <AuthContext.Provider value={{ user, checking, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// The hook stays next to the context; the lint rule below is only about Fast Refresh
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}