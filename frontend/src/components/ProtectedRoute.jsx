
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  // Wait until authentication check finishes
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080d18]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>

          <p className="text-cyan-400 font-medium">
            Verifying Authentication...
          </p>
        </div>
      </div>
    );
  }

  // Redirect if user is not logged in
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Allow authenticated users
  return <Outlet />;
};

export default ProtectedRoute;
