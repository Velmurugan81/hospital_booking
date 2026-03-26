import React, { useEffect, useState } from "react";
import { getDoctors, createDoctor, deleteDoctor } from "../api";
import { useToast } from "../components/Toast";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const SPECS = ["Cardiologist","Neurologist","Pediatrician","Orthopedic","Dermatologist","General Physician","ENT","Ophthalmologist","Psychiatrist","Gynecologist"];

const emptyForm = { name: "", specialization: "", experience_years: "", email: "", phone: "" };
const emptySlot = { day_of_week: 0, start_time: "09:00", end_time: "09:30" };

export default function Admin() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [slots, setSlots] = useState([{ ...emptySlot }]);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = () => getDoctors().then((r) => { setDoctors(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!form.name.trim() || !form.specialization.trim()) { toast("Name and specialization required", "error"); return; }
    setSubmitting(true);
    try {
      await createDoctor({
        ...form,
        experience_years: Number(form.experience_years) || 0,
        slots,
      });
      toast("Doctor added successfully!", "success");
      setShowModal(false);
      setForm(emptyForm);
      setSlots([{ ...emptySlot }]);
      load();
    } catch (e) {
      toast(e.response?.data?.error || "Failed to add doctor", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete Dr. ${name}? This will also delete their appointments.`)) return;
    try {
      await deleteDoctor(id);
      toast("Doctor removed", "success");
      load();
    } catch { toast("Failed to delete", "error"); }
  };

  const addSlot = () => setSlots([...slots, { ...emptySlot }]);
  const removeSlot = (i) => setSlots(slots.filter((_, idx) => idx !== i));
  const updateSlot = (i, key, val) => {
    const updated = [...slots];
    updated[i] = { ...updated[i], [key]: val };
    setSlots(updated);
  };

  const initials = (name) => name.split(" ").map(w => w[0]).slice(0,2).join("");

  return (
    <div>
      <div className="page-header">
        <div className="container flex items-center justify-between" style={{ flexWrap: "wrap", gap: 16 }}>
          <div>
            <h2>Admin Panel</h2>
            <p>Manage doctors and their schedules</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Doctor</button>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 24px" }}>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : doctors.length === 0 ? (
          <div className="empty-state">
            <div className="icon">👨‍⚕️</div>
            <h3>No doctors yet</h3>
            <p>Add your first doctor to get started</p>
          </div>
        ) : (
          <div className="grid-3">
            {doctors.map((d) => (
              <div className="card doctor-card" key={d.id}>
                <div className="flex gap-3 items-center" style={{ marginBottom: 14 }}>
                  <div className="doctor-avatar" style={{ width: 48, height: 48, fontSize: "1.1rem" }}>{initials(d.name)}</div>
                  <div className="doctor-info">
                    <div className="doctor-name" style={{ fontSize: "1rem" }}>{d.name}</div>
                    <div className="text-muted text-sm">{d.specialization}</div>
                  </div>
                </div>
                {d.experience_years > 0 && <div className="text-sm" style={{ marginBottom: 4 }}>⭐ {d.experience_years} yrs</div>}
                {d.email && <div className="text-muted text-sm" style={{ marginBottom: 4 }}>✉️ {d.email}</div>}
                {d.phone && <div className="text-muted text-sm" style={{ marginBottom: 14 }}>📞 {d.phone}</div>}
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(d.id, d.name)}>Remove Doctor</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontFamily: "DM Serif Display", fontSize: "1.3rem" }}>Add New Doctor</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ display: "grid", gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" placeholder="Dr. Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Specialization *</label>
                    <select className="form-control" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })}>
                      <option value="">Select…</option>
                      {SPECS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Experience (years)</label>
                    <input className="form-control" type="number" min="0" placeholder="0" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-control" type="email" placeholder="doctor@hospital.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-control" placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
                    <label className="form-label">Time Slots</label>
                    <button className="btn btn-outline btn-sm" onClick={addSlot}>+ Add Slot</button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {slots.map((slot, i) => (
                      <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 8, alignItems: "center" }}>
                        <select className="form-control" style={{ fontSize: "0.82rem" }} value={slot.day_of_week} onChange={(e) => updateSlot(i, "day_of_week", Number(e.target.value))}>
                          {DAYS.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
                        </select>
                        <input type="time" className="form-control" style={{ fontSize: "0.82rem" }} value={slot.start_time} onChange={(e) => updateSlot(i, "start_time", e.target.value)} />
                        <input type="time" className="form-control" style={{ fontSize: "0.82rem" }} value={slot.end_time} onChange={(e) => updateSlot(i, "end_time", e.target.value)} />
                        <button className="btn btn-ghost btn-sm" onClick={() => removeSlot(i)} disabled={slots.length === 1}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd} disabled={submitting}>
                {submitting ? "Adding…" : "Add Doctor"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
