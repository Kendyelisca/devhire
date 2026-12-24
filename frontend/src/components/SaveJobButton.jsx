import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSavedJobs } from "../context/SavedJobsContext";

export default function SaveJobButton({ job }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    isSaved,
    isPending,
    loading,
    toggleSavedJob,
  } = useSavedJobs();

  if (!job || job.isDemo) return null;

  if (user && user.role !== "candidate") {
    return null;
  }

  const saved = isSaved(job.id);
  const pending = isPending(job.id);

  const label = pending
    ? "Updating saved job"
    : saved
      ? "Remove saved job"
      : user
        ? "Save job"
        : "Sign in to save job";

  async function handleClick(event) {
    event.stopPropagation();

    if (!user) {
      navigate("/login");
      return;
    }

    await toggleSavedJob(job);
  }

  return (
    <button
      type="button"
      className={`save-job-button ${saved ? "saved" : ""}`}
      onClick={handleClick}
      disabled={Boolean(user && (loading || pending))}
      aria-label={label}
      aria-pressed={saved}
      aria-busy={pending}
      title={label}
    >
      {pending ? "..." : saved ? "\u2665" : "\u2661"}
    </button>
  );
}
