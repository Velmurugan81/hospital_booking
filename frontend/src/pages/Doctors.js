import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDoctors } from "../api";

const SPEC_COLORS = {
  Cardiologist: "badge-rose",
  Neurologist: "badge-navy",
  Pediatrician: "badge-gold",
  Orthopedic: "badge-teal",
  Dermatologist: "badge-teal",
};

const DAY_NAMES = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specFilter, setSpecFilter] = useState("");

  useEffect(() => {
    getDoctors().then((r) => { setDoctors(r.data); setLoading(false); });
  }, []);

  const specs = [...new Set(doctors.map((d) => d.specialization))].sort();

  const filtered = doctors.filter((d) => {
    const q = search.toLowerCase();
    return (
      (!q || d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q)) &&
      (!specFilter || d.specialization === specFilter)
    );
  });

  const initials = (name) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

  if (loading) return (
    <div>
      <div className="page-header"><div className="container"><h2>Our Doctors</h2></div></div>
      <div className="container"><div className="loading-center"><div className="spinner"/><span>Loading doctors…</span></div></div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h2>Our Doctors</h2>
          <p>{doctors.length} specialists ready to help</p>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 24px" }}>
        <div className="filter-bar">
          <div className="form-group" style={{ flex: 2, minWidth: 220 }}>
            <label className="form-label">Search</label>
            <input className="form-control" placeholder="Search by name or specialty…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 180 }}>
            <label className="form-label">Specialization</label>
            <select className="form-control" value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
              <option value="">All Specializations</option>
              {specs.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🔍</div>
            <h3>No doctors found</h3>
            <p>Try adjusting your search filters</p>
          </div>
        ) : (
          <div className="grid-3">
            {filtered.map((d) => (
              <div className="card doctor-card" key={d.id}>
                <div className="flex gap-3 items-center" style={{ marginBottom: 16 }}>
                  <div className="doctor-avatar">{initials(d.name)}</div>
                  <div className="doctor-info">
                    <div className="doctor-name">{d.name}</div>
                    <span className={`badge ${SPEC_COLORS[d.specialization] || "badge-navy"}`}>{d.specialization}</span>
                  </div>
                </div>
                {d.experience_years > 0 && (
                  <div className="doctor-exp" style={{ marginBottom: 8 }}>⭐ {d.experience_years} years experience</div>
                )}
                {d.phone && <div className="text-muted text-sm" style={{ marginBottom: 4 }}>📞 {d.phone}</div>}
                {d.email && <div className="text-muted text-sm" style={{ marginBottom: 16 }}>✉️ {d.email}</div>}
                <div className="flex gap-2 mt-2">
                  <Link to={`/doctors/${d.id}`} className="btn btn-ghost btn-sm">View Slots</Link>
                  <Link to={`/book?doctorId=${d.id}`} className="btn btn-primary btn-sm">Book →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
