import React, { useEffect, useState } from "react";
import { getAppointments, cancelAppointment, getDoctors } from "../api";
import { useToast } from "../components/Toast";
import { format } from "date-fns";

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ doctor_id: "", date: "", status: "" });
  const toast = useToast();

  const load = (f = filters) => {
    const params = {};
    if (f.doctor_id) params.doctor_id = f.doctor_id;
    if (f.date) params.date = f.date;
    if (f.status) params.status = f.status;
    getAppointments(params).then((r) => { setAppointments(r.data); setLoading(false); });
  };

  useEffect(() => {
    getDoctors().then((r) => setDoctors(r.data));
    load();
  }, []);

  const handleFilter = (key, val) => {
    const newF = { ...filters, [key]: val };
    setFilters(newF);
    load(newF);
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await cancelAppointment(id);
      toast("Appointment cancelled", "success");
      load();
    } catch { toast("Failed to cancel", "error"); }
  };

  const confirmed = appointments.filter(a => a.status === "confirmed").length;

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h2>Appointments</h2>
          <p>{appointments.length} total · {confirmed} confirmed</p>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 24px" }}>
        <div className="filter-bar">
          <div className="form-group" style={{ flex: 1, minWidth: 180 }}>
            <label className="form-label">Filter by Doctor</label>
            <select className="form-control" value={filters.doctor_id} onChange={(e) => handleFilter("doctor_id", e.target.value)}>
              <option value="">All Doctors</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 160 }}>
            <label className="form-label">Filter by Date</label>
            <input type="date" className="form-control" value={filters.date} onChange={(e) => handleFilter("date", e.target.value)} />
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 140 }}>
            <label className="form-label">Status</label>
            <select className="form-control" value={filters.status} onChange={(e) => handleFilter("status", e.target.value)}>
              <option value="">All</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => { setFilters({ doctor_id: "", date: "", status: "" }); load({ doctor_id: "", date: "", status: "" }); }}>
            Clear
          </button>
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📋</div>
            <h3>No appointments found</h3>
            <p>Try adjusting filters or book a new appointment</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {appointments.map((a) => (
              <div className="card appt-card" key={a.id}>
                <div className="flex items-center justify-between" style={{ flexWrap: "wrap", gap: 12 }}>
                  <div className="flex items-center gap-3">
                    <div className={`appt-status-dot ${a.status}`} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "1rem" }}>{a.patient_name}</div>
                      <div className="text-muted text-sm">{a.doctor_name} · {a.doctor_specialization}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3" style={{ flexWrap: "wrap" }}>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        {format(new Date(a.appointment_date + "T00:00:00"), "MMM d, yyyy")}
                      </div>
                      <div className="text-muted text-sm">{a.start_time} – {a.end_time}</div>
                    </div>
                    <span className={`badge ${a.status === "confirmed" ? "badge-teal" : "badge-rose"}`}>
                      {a.status}
                    </span>
                    {a.status === "confirmed" && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleCancel(a.id)}>Cancel</button>
                    )}
                  </div>
                </div>
                {a.notes && <div className="text-muted text-sm mt-2" style={{ paddingLeft: 22 }}>📝 {a.notes}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
