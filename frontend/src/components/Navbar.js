import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const isAdmin = !!localStorage.getItem("admin_token");

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    navigate("/");
    window.location.reload(); // refresh so navbar updates
  };

  return (
    <nav className="nav">
      <div className="nav-inner">
        <NavLink to="/" className="nav-brand">
          <div className="nav-brand-icon">🏥</div>
          <h1>VEL- Hospital</h1>
        </NavLink>
        <div className="nav-links">
          <NavLink to="/" end className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            Home
          </NavLink>
          <NavLink to="/doctors" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            Doctors
          </NavLink>
          <NavLink to="/book" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            Book
          </NavLink>
          <NavLink to="/appointments" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
            Appointments
          </NavLink>

          {/* ✅ Admin link — only visible when logged in */}
          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
              Admin
            </NavLink>
          )}

          {/* ✅ Show Login or Logout button based on auth state */}
          {isAdmin ? (
            <button
              onClick={handleLogout}
              className="nav-link"
              style={{ background: "none", border: "none", cursor: "pointer", color: "#e74c3c" }}
            >
              Logout
            </button>
          ) : (
            <NavLink to="/admin-login" className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
              Admin Login
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}