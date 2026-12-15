
import { Routes, Route, Navigate } from "react-router-dom";

import AuthPortal from "./pages/AuthPortal";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";

function App() {
  return (
    <Routes>
      {/* Login and Register */}
      <Route path="/" element={<AuthPortal />} />

      {/* Forgot Password Reset Page */}
      <Route
        path="/reset-password/:token"
        element={<AuthPortal />}
      />

      <Route
        path="/verify-email/:token"
        element={<VerifyEmail />}
      />

      <Route path="/dashboard" element={<Dashboard />} />

      {/* Unknown URL */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
