import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

// ✅ Set your admin credentials here
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "vel@123";

function generateFakeJWT(username) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({
    sub: username,
    role: "admin",
    exp: Date.now() + 3600000, // 1 hour
  }));
  const signature = btoa(username + ADMIN_PASSWORD);
  return `${header}.${payload}.${signature}`;
}

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      const token = generateFakeJWT(username);
      localStorage.setItem("admin_token", token);
      navigate("/admin");
    } else {
      setError("Invalid username or password");
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "80vh" }}>
      <div className="card" style={{ width: 380, padding: "40px 32px" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: "2.5rem" }}>🔐</div>
          <h2 style={{ margin: "12px 0 4px" }}>Admin Login</h2>
          <p className="text-muted">Restricted access only</p>
        </div>

        {error && (
          <div style={{ background: "#fee2e2", color: "#dc2626", padding: "10px 14px",
            borderRadius: 8, marginBottom: 16, fontSize: "0.9rem" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>Username</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={{ width: "100%" }}
            />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ width: "100%" }}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
            Login →
          </button>
        </form>
      </div>
    </div>
  );
}