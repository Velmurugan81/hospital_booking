import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import { ToastProvider } from "./components/Toast";
import Home from "./pages/Home";
import Doctors from "./pages/Doctors";
import DoctorDetail from "./pages/DoctorDetail";
import Book from "./pages/Book";
import Appointments from "./pages/Appointments";
import Admin from "./pages/Admin";
import AdminLogin from "./pages/AdminLogin";

// ✅ Protects /admin route — redirects to login if no valid token
function ProtectedAdmin() {
  const token = localStorage.getItem("admin_token");
  if (!token) return <Navigate to="/admin-login" replace />;

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    if (payload.role !== "admin" || payload.exp < Date.now()) {
      localStorage.removeItem("admin_token");
      return <Navigate to="/admin-login" replace />;
    }
  } catch {
    return <Navigate to="/admin-login" replace />;
  }

  return <Admin />;
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/"             element={<Home />} />
          <Route path="/doctors"      element={<Doctors />} />
          <Route path="/doctors/:id"  element={<DoctorDetail />} />
          <Route path="/book"         element={<Book />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/admin-login"  element={<AdminLogin />} />
          <Route path="/admin"        element={<ProtectedAdmin />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}