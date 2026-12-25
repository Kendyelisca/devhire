import { createContext, useContext, useEffect, useState } from "react";

import {
  apiRequest,
  TOKEN_KEY,
  SESSION_EXPIRED_EVENT,
} from "../utils/api";

const AuthContext = createContext(null);

const SESSION_KEY = "devhire-current-user";

function normalizeUser(user) {
  const roleMap = {
    DEVELOPER: "candidate",
    candidate: "candidate",
    EMPLOYER: "employer",
    employer: "employer",
    ADMIN: "admin",
    admin: "admin",
  };

  return {
    ...user,
    role: roleMap[user.role] || user.role,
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
    let disposed = false;

    localStorage.removeItem("devhire-users");

    function clearSession(expectedToken) {
      if (
        !expectedToken ||
        localStorage.getItem(TOKEN_KEY) !== expectedToken
      ) return;

      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);

      setUser(null);
    }

    function handleSessionExpired(event) {
      clearSession(event.detail?.token);
    }

    function synchronizeStoredSession(event) {
      if (
        event.key !== null &&
        event.key !== TOKEN_KEY &&
        event.key !== SESSION_KEY
      ) return;

      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setUser(null);
        return;
      }

      try {
        const storedUser = JSON.parse(
          localStorage.getItem(SESSION_KEY),
        );

        setUser(
          storedUser?.id
            ? normalizeUser(storedUser)
            : null,
        );
      } catch {
        setUser(null);
      }
    }

    async function synchronizeAccount() {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token || disposed) return;

      try {
        const data = await apiRequest("/auth/me", {
          cache: "no-store",
        });

        if (
          disposed ||
          localStorage.getItem(TOKEN_KEY) !== token ||
          !data.user?.id
        ) return;

        let storedUser = null;

        try {
          storedUser = JSON.parse(
            localStorage.getItem(SESSION_KEY),
          );
        } catch {
          // Ignore invalid cached account data.
        }

        const updatedUser = normalizeUser({
          ...(storedUser?.id === data.user.id
            ? storedUser
            : {}),
          ...data.user,
        });

        const serialized = JSON.stringify(updatedUser);

        if (
          localStorage.getItem(SESSION_KEY) !== serialized
        ) {
          localStorage.setItem(SESSION_KEY, serialized);
        }

        setUser(updatedUser);
      } catch (error) {
        if (!disposed && error.status === 401) {
          clearSession(token);
        }
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void synchronizeAccount();
      }
    }

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired,
    );

    window.addEventListener(
      "storage",
      synchronizeStoredSession,
    );

    window.addEventListener(
      "online",
      synchronizeAccount,
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    if (localStorage.getItem(TOKEN_KEY)) {
      void synchronizeAccount();
    } else {
      localStorage.removeItem(SESSION_KEY);
      setUser(null);
    }

    return () => {
      disposed = true;

      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired,
      );

      window.removeEventListener(
        "storage",
        synchronizeStoredSession,
      );

      window.removeEventListener(
        "online",
        synchronizeAccount,
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );
    };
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
      cache: "no-store",
      body: JSON.stringify({ email, password }),
    });

    if (data.mfaRequired === true) {
      if (
        !data.challengeToken ||
        !data.expiresAt ||
        data.accessToken
      ) {
        throw new Error("Invalid verification challenge.");
      }

      return data;
    }

    return saveSession(data);
  }

  async function verifyAdminMfa({
    challengeToken,
    code,
    method = "totp",
  }) {
    const data = await apiRequest("/auth/mfa/verify", {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({
        challengeToken,
        code,
        method,
      }),
    });

    if (
      data.mfaVerified !== true ||
      data.user?.role !== "ADMIN" ||
      data.user?.mfaEnabled !== true ||
      typeof data.accessToken !== "string" ||
      !data.accessToken
    ) {
      throw new Error("Invalid administrator authentication response.");
    }

    return data;
  }

  function completeAdminMfa(data) {
    if (
      data.mfaVerified !== true ||
      data.user?.role !== "ADMIN" ||
      data.user?.mfaEnabled !== true ||
      typeof data.accessToken !== "string" ||
      !data.accessToken
    ) {
      throw new Error("Administrator verification required.");
    }

    return saveSession({
      user: data.user,
      accessToken: data.accessToken,
    });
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

  async function refreshCurrentUser() {
    const sessionToken = localStorage.getItem(TOKEN_KEY);

    if (!sessionToken) return null;

    try {
      const data = await apiRequest("/auth/me", {
        cache: "no-store",
      });

      if (
        localStorage.getItem(TOKEN_KEY) !== sessionToken
      ) {
        return null;
      }

      if (!data.user?.id) {
        throw new Error("Invalid account response.");
      }

      const normalizedUser = normalizeUser(data.user);

      let storedUser = null;

      try {
        storedUser = JSON.parse(
          localStorage.getItem(SESSION_KEY),
        );
      } catch {
        // Ignore invalid cached account data.
      }

      const updatedUser = normalizeUser({
        ...(storedUser?.id === normalizedUser.id
          ? storedUser
          : {}),
        ...data.user,
      });

      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(updatedUser),
      );

      setUser(updatedUser);

      return updatedUser;
    } catch (error) {
      if (
        error.status === 401 &&
        localStorage.getItem(TOKEN_KEY) === sessionToken
      ) {
        logout();
      }

      throw error;
    }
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
        verifyAdminMfa,
        completeAdminMfa,
        logout,
        updatePassword,
        synchronizeEmployerProfile,
        refreshCurrentUser,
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
