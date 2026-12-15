
import { Routes, Route, Navigate } from "react-router-dom";

import AuthPortal from "./pages/AuthPortal";
import VerifyEmail from "./pages/VerifyEmail";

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

      {/* Unknown URL */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
