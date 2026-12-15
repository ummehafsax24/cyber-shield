
import { Routes, Route, Navigate } from "react-router-dom";

import AuthPortal from "./pages/AuthPortal";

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

      {/* Unknown URL */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
