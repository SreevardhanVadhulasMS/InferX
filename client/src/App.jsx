import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Playground from "./pages/Playground";
import GoogleAuthSuccess from "./pages/GoogleAuthSuccess";

/* 🔐 Protected Route */
function ProtectedRoute({ children }) {
  const [token, setToken] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem("inferx_token");
    setToken(storedToken);
  }, []);

  // ⏳ prevent redirect before checking token
  if (token === null) return null; // you can put a loader here

  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Google OAuth success handler */}
        <Route path="/auth/success" element={<GoogleAuthSuccess />} />

        {/* Public routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected route */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <Playground />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}