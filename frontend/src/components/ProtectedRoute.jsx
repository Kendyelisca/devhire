import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getWorkspacePath } from "../utils/workspaceRoutes";

export default function ProtectedRoute({ allowedRole }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={getWorkspacePath(user.role)}
        replace
      />
    );
  }

  return <Outlet />;
}
