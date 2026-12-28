import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  apiRequest,
  TOKEN_KEY,
  SESSION_EXPIRED_EVENT,
} from "../utils/api";

const AuthContext = createContext(null);

const SESSION_KEY = "devhire-current-user";

function withAuthLock(operation) {
  if (navigator.locks?.request) {
    return navigator.locks.request(
      "devhire-session-refresh",
      operation,
    );
  }

  return operation();
}

function normalizeUser(user) {
  if (!user) return null;

  const roleMap = {
    DEVELOPER: "candidate",
    EMPLOYER: "employer",
    ADMIN: "admin",
    candidate: "candidate",
    employer: "employer",
    admin: "admin",
  };

  return {
    ...user,
    role: roleMap[user.role] || user.role,
    company:
      user.employer?.companyName ||
      user.company ||
      "",
  };
}

function clearLocalSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("devhire-access-token");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [initializing, setInitializing] =
    useState(true);

  const [initializationError, setInitializationError] =
    useState("");

  function saveSession(data) {
    if (
      data.authenticated !== true ||
      typeof data.sessionId !== "string" ||
      !data.sessionId ||
      !data.user?.id
    ) {
      throw new Error(
        "Invalid authentication response.",
      );
    }

    const normalized = normalizeUser(data.user);

    localStorage.setItem(
      TOKEN_KEY,
      data.sessionId,
    );

    localStorage.removeItem(SESSION_KEY);

    setUser(normalized);

    return normalized;
  }

  useEffect(() => {
    let active = true;
    let revision = 0;

    localStorage.removeItem("devhire-users");
    localStorage.removeItem("devhire-current-user");

    async function synchronizeAccount() {
      const currentRevision = ++revision;

      const expectedSessionId =
        localStorage.getItem(TOKEN_KEY);

      try {
        const data = await apiRequest(
          "/auth/me",
          { cache: "no-store" },
        );

        if (
          !active ||
          currentRevision !== revision ||
          localStorage.getItem(TOKEN_KEY) !==
            expectedSessionId
        ) {
          return;
        }

        saveSession(data);
        setInitializationError("");
      } catch (error) {
        if (
          !active ||
          currentRevision !== revision ||
          localStorage.getItem(TOKEN_KEY) !==
            expectedSessionId
        ) {
          return;
        }

        if (error.status === 401) {
          clearLocalSession();
          setUser(null);
          setInitializationError("");
        } else if (!expectedSessionId) {
          setUser(null);
          setInitializationError("");
        } else {
          setInitializationError(
            "Unable to verify your session. Please try again.",
          );
        }
      } finally {
        if (
          active &&
          currentRevision === revision
        ) {
          setInitializing(false);
        }
      }
    }

    function handleSessionExpired(event) {
      const expectedToken = event.detail?.token;

      if (
        expectedToken &&
        localStorage.getItem(TOKEN_KEY) !==
          expectedToken
      ) {
        return;
      }

      revision += 1;
      clearLocalSession();
      setUser(null);
      setInitializing(false);
      setInitializationError("");
    }

    function handleStorage(event) {
      if (
        event.key !== TOKEN_KEY &&
        event.key !== null
      ) {
        return;
      }

      revision += 1;
      setUser(null);

      if (!localStorage.getItem(TOKEN_KEY)) {
        setInitializing(false);
        return;
      }

      setInitializing(true);
      void synchronizeAccount();
    }

    function handleVisibility() {
      if (
        document.visibilityState === "visible" &&
        localStorage.getItem(TOKEN_KEY)
      ) {
        void synchronizeAccount();
      }
    }

    function handleOnline() {
      void synchronizeAccount();
    }

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired,
    );

    window.addEventListener(
      "storage",
      handleStorage,
    );

    window.addEventListener(
      "online",
      handleOnline,
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibility,
    );

    void synchronizeAccount();

    return () => {
      active = false;
      revision += 1;

      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired,
      );

      window.removeEventListener(
        "storage",
        handleStorage,
      );

      window.removeEventListener(
        "online",
        handleOnline,
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility,
      );
    };
  }, []);

  async function registerInternal(payload) {
    const isEmployer =
      payload.role === "employer" ||
      payload.role === "EMPLOYER";

    const endpoint = isEmployer
      ? "/auth/register/employer"
      : "/auth/register";

    const body = {
      name: payload.name,
      email: payload.email,
      password: payload.password,
      legalAcceptance: payload.legalAcceptance,
      ...(isEmployer
        ? {
            companyName:
              payload.companyName ||
              payload.company,
          }
        : {}),
    };

    const data = await apiRequest(endpoint, {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify(body),
    });

    return saveSession(data);
  }

  async function loginInternal(email, password) {
    const data = await apiRequest(
      "/auth/login",
      {
        method: "POST",
        cache: "no-store",
        body: JSON.stringify({
          email,
          password,
        }),
      },
    );

    if (data.mfaRequired === true) {
      if (
        !data.challengeToken ||
        !data.expiresAt ||
        data.authenticated === true
      ) {
        throw new Error(
          "Invalid MFA challenge.",
        );
      }

      return data;
    }

    return saveSession(data);
  }

  async function verifyAdminMfaInternal({
    challengeToken,
    code,
    method = "totp",
  }) {
    const data = await apiRequest(
      "/auth/mfa/verify",
      {
        method: "POST",
        cache: "no-store",
        body: JSON.stringify({
          challengeToken,
          code,
          method,
        }),
      },
    );

    if (
      data.authenticated !== true ||
      data.mfaVerified !== true ||
      data.user?.role !== "ADMIN" ||
      data.user?.mfaEnabled !== true ||
      !data.sessionId
    ) {
      throw new Error(
        "Administrator verification failed.",
      );
    }

    return data;
  }

  function completeAdminMfa(data) {
    if (
      data.mfaVerified !== true ||
      data.user?.role !== "ADMIN" ||
      data.user?.mfaEnabled !== true
    ) {
      throw new Error(
        "Administrator verification required.",
      );
    }

    return saveSession(data);
  }

  async function refreshCurrentUser() {
    const sessionId =
      localStorage.getItem(TOKEN_KEY);

    if (!sessionId) return null;

    const data = await apiRequest(
      "/auth/me",
      { cache: "no-store" },
    );

    if (
      localStorage.getItem(TOKEN_KEY) !==
        sessionId ||
      data.sessionId !== sessionId
    ) {
      return null;
    }

    return saveSession(data);
  }

  function synchronizeEmployerProfile(profile) {
    if (!localStorage.getItem(TOKEN_KEY)) {
      return;
    }

    setUser((current) => {
      if (
        !current ||
        current.role !== "employer"
      ) {
        return current;
      }

      if (
        profile?.id &&
        current.employer?.id &&
        profile.id !== current.employer.id
      ) {
        return current;
      }

      return normalizeUser({
        ...current,
        employer: {
          ...current.employer,
          ...profile,
        },
      });
    });
  }

  async function logoutInternal() {
    const sessionId =
      localStorage.getItem(TOKEN_KEY);

    await apiRequest("/auth/logout", {
      method: "POST",
      cache: "no-store",
    });

    if (
      localStorage.getItem(TOKEN_KEY) ===
      sessionId
    ) {
      clearLocalSession();
      setUser(null);
    }
  }

  function register(payload) {
    return withAuthLock(
      () => registerInternal(payload),
    );
  }

  function login(email, password) {
    return withAuthLock(
      () => loginInternal(email, password),
    );
  }

  function verifyAdminMfa(payload) {
    return withAuthLock(
      () => verifyAdminMfaInternal(payload),
    );
  }

  function logout() {
    const expectedSessionId =
      localStorage.getItem(TOKEN_KEY);

    return withAuthLock(() => {
      if (
        localStorage.getItem(TOKEN_KEY) !==
        expectedSessionId
      ) {
        return;
      }

      return logoutInternal();
    });
  }

  async function updatePassword() {
    throw new Error(
      "Password updates are not connected.",
    );
  }

  if (initializing || initializationError) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#101322",
          color: "#e5e7eb",
        }}
      >
        <div
          style={{
            textAlign: "center",
            padding: 24,
          }}
        >
          <h2>DevHire</h2>

          <p>
            {initializing
              ? "Verifying your session..."
              : initializationError}
          </p>

          {!initializing && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          )}
        </div>
      </main>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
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
    throw new Error(
      "useAuth must be used within AuthProvider.",
    );
  }

  return context;
}
