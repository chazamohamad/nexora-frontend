import { useEffect } from "react";
import { Navigate, Outlet } from "react-router";

import { isAuthenticated, clearAuthData } from "../utils/session-storage";

function ProtectedRoute() {
  const hasValidSession = isAuthenticated();

  useEffect(() => {
    if (!hasValidSession) {
      clearAuthData();
    }
  }, [hasValidSession]);

  if (!hasValidSession) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
