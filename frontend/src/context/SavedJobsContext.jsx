import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { TOKEN_KEY } from "../utils/api";

import {
  getSavedJobs,
  saveJob,
  removeSavedJob,
} from "../utils/savedJobApi";

const SavedJobsContext = createContext(null);

export function SavedJobsProvider({ children }) {
  const { user } = useAuth();

  const accountId =
    user?.role === "candidate" ? user.id : null;

  const sessionToken = accountId
    ? localStorage.getItem(TOKEN_KEY)
    : null;

  const sessionKey = accountId && sessionToken
    ? `${accountId}:${sessionToken}`
    : null;

  return (
    <SavedJobsSession
      key={sessionKey || "guest"}
      accountId={accountId}
      sessionToken={sessionToken}
    >
      {children}
    </SavedJobsSession>
  );
}

function SavedJobsSession({
  children,
  accountId,
  sessionToken,
}) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(Boolean(accountId));
  const [error, setError] = useState("");
  const [pendingIds, setPendingIds] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const pending = useRef(new Set());
  const mounted = useRef(false);

  function isCurrentSession() {
    return (
      mounted.current &&
      localStorage.getItem(TOKEN_KEY) === sessionToken
    );
  }

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!accountId || !sessionToken) {
      setJobs([]);
      setLoading(false);
      return;
    }

    async function loadSavedJobs() {
      setLoading(true);
      setError("");

      try {
        const data = await getSavedJobs();

        if (active && isCurrentSession()) {
          setJobs(data);
        }
      } catch (error) {
        if (active && isCurrentSession()) {
          setError(
            error.status === 401
              ? "Your session has expired. Please sign in again."
              : error.message || "Unable to load saved jobs."
          );
        }
      } finally {
        if (active && isCurrentSession()) {
          setLoading(false);
        }
      }
    }

    loadSavedJobs();

    return () => {
      active = false;
    };
  }, [accountId, sessionToken, refreshKey]);

  function isSaved(jobId) {
    return jobs.some((job) => job.id === jobId);
  }

  function isPending(jobId) {
    return pendingIds.includes(jobId);
  }

  function refreshSavedJobs() {
    if (pending.current.size > 0) return;

    setLoading(true);
    setRefreshKey((current) => current + 1);
  }

  async function toggleSavedJob(job) {
    if (!accountId || !isCurrentSession()) {
      return false;
    }

    if (
      !job?.id ||
      job.isDemo ||
      loading ||
      pending.current.has(job.id)
    ) {
      return false;
    }

    const jobId = job.id;
    const alreadySaved = isSaved(jobId);

    pending.current.add(jobId);

    setPendingIds(Array.from(pending.current));
    setError("");

    try {
      if (alreadySaved) {
        await removeSavedJob(jobId);

        if (isCurrentSession()) {
          setJobs((current) =>
            current.filter((item) => item.id !== jobId)
          );
        }
      } else {
        const record = await saveJob(jobId);

        if (isCurrentSession()) {
          setJobs((current) => [
            {
              ...job,
              savedJobId: record.id,
              savedAt: record.createdAt,
            },
            ...current.filter((item) => item.id !== jobId),
          ]);
        }
      }

      return isCurrentSession();
    } catch (error) {
      if (isCurrentSession()) {
        setError(
          error.status === 401
            ? "Your session has expired. Please sign in again."
            : error.message || "Unable to update saved jobs."
        );
      }

      return false;
    } finally {
      pending.current.delete(jobId);

      if (isCurrentSession()) {
        setPendingIds(Array.from(pending.current));
      }
    }
  }

  return (
    <SavedJobsContext.Provider
      value={{
        savedJobs: jobs,
        savedJobIds: jobs.map((job) => job.id),
        loading,
        error,
        isSaved,
        isPending,
        toggleSavedJob,
        refreshSavedJobs,
      }}
    >
      {children}
    </SavedJobsContext.Provider>
  );
}

export function useSavedJobs() {
  const context = useContext(SavedJobsContext);

  if (!context) {
    throw new Error(
      "useSavedJobs must be used inside SavedJobsProvider."
    );
  }

  return context;
}
