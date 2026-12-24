import { createContext, useContext, useEffect, useState } from "react";

import { apiRequest, TOKEN_KEY } from "../utils/api";

const AuthContext = createContext(null);

const SESSION_KEY = "devhire-current-user";

function normalizeUser(user) {
  return {
    ...user,
    role: ["EMPLOYER", "employer"].includes(user.role) ? "employer" : user.role === "DEVELOPER" || user.role === "candidate" ? "candidate" : user.role,
    company: user.employer?.companyName || "",
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) return null;

    try {
      const storedUser = JSON.parse(localStorage.getItem(SESSION_KEY));

      return storedUser ? normalizeUser(storedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);

    // Remove the old demo authentication data.
    // It stored passwords in localStorage.
    localStorage.removeItem("devhire-users");

    if (!token) {
      localStorage.removeItem(SESSION_KEY);
      setUser(null);
      return;
    }

    apiRequest("/auth/me")
      .then((data) => {
        const normalizedUser = normalizeUser(data.user);

        localStorage.setItem(SESSION_KEY, JSON.stringify(normalizedUser));

        setUser(normalizedUser);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(SESSION_KEY);
        setUser(null);
      });
  }, []);

  function saveSession(data) {
    const normalizedUser = normalizeUser(data.user);

    localStorage.setItem(TOKEN_KEY, data.accessToken);

    localStorage.setItem(SESSION_KEY, JSON.stringify(normalizedUser));

    setUser(normalizedUser);

    return normalizedUser;
  }

  async function register({ name, email, password, role, company }) {
    const isEmployer = role === "employer";

    const endpoint = isEmployer ? "/auth/register/employer" : "/auth/register";

    const payload = {
      name,
      email,
      password,
      ...(isEmployer ? { companyName: company } : {}),
    };

    const data = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return saveSession(data);
  }

  async function login(email, password) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    return saveSession(data);
  }

  function synchronizeEmployerProfile(profile) {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token || user?.role !== "employer") return;

    if (!profile || profile.id !== user.employer?.id) return;

    const updatedUser = normalizeUser({
      ...user,
      employer: {
        ...user.employer,
        ...profile,
      },
    });

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(updatedUser)
    );

    setUser(updatedUser);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  async function updatePassword() {
    throw new Error("Password reset is not connected to the backend yet.");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        register,
        login,
        logout,
        updatePassword,
        synchronizeEmployerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
