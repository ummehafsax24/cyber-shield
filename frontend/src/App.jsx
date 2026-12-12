import { Routes, Route } from "react-router-dom";
import ResetPassword from "./pages/ResetPassword";

function App() {
  return (
    <Routes>
      <Route path="/reset-password/:token" element={<ResetPassword />} />

    </Routes>
  );
}

export default App;