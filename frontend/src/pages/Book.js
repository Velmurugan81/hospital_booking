import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getDoctors, getDoctorSlots, createAppointment } from "../api";
import { useToast } from "../components/Toast";
import { format, addDays } from "date-fns";

export default function Book() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ patient_name: "", patient_email: "", patient_phone: "", notes: "" });

  useEffect(() => {
    getDoctors().then((r) => {
      setDoctors(r.data);
      const preId = searchParams.get("doctorId");
      if (preId) {
        const found = r.data.find((d) => String(d.id) === preId);
        if (found) { setSelectedDoctor(found); setStep(2); }
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return;
    setSlotsLoading(true);
    setSelectedSlot(null);
    getDoctorSlots(selectedDoctor.id, selectedDate)
      .then((r) => setSlots(r.data))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedDoctor, selectedDate]);

  const next7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));
  const initials = (name) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

  const handleSubmit = async () => {
    if (!form.patient_name.trim()) { toast("Patient name is required", "error"); return; }
    setSubmitting(true);
    try {
      await createAppointment({
        patient_name: form.patient_name,
        patient_email: form.patient_email || undefined,
        patient_phone: form.patient_phone || undefined,
        notes: form.notes || undefined,
        doctor_id: selectedDoctor.id,
        appointment_date: selectedDate,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
      });
      toast("Appointment booked successfully! 🎉", "success");
      navigate("/appointments");
    } catch (e) {
      toast(e.response?.data?.error || "Booking failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h2>Book an Appointment</h2>
          <p>Choose your doctor, pick a slot, confirm</p>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 24px", maxWidth: 800 }}>
        {/* Steps */}
        <div className="steps">
          {["Select Doctor", "Choose Slot", "Your Details", "Confirm"].map((label, i) => (
            <div key={label} className={`step ${step === i + 1 ? "active" : step > i + 1 ? "done" : ""}`}>
              <div className="step-circle">{step > i + 1 ? "✓" : i + 1}</div>
              <div className="step-label">{label}</div>
            </div>
          ))}
        </div>

        {/* Step 1: Select Doctor */}
        {step === 1 && (
          <div>
            <h3 style={{ marginBottom: 20 }}>Select a Doctor</h3>
            <div className="grid-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
              {doctors.map((d) => (
                <div
                  key={d.id}
                  className="card doctor-card"
                  style={{ cursor: "pointer", border: selectedDoctor?.id === d.id ? "2px solid var(--teal)" : "1px solid var(--border)" }}
                  onClick={() => { setSelectedDoctor(d); setStep(2); }}
                >
                  <div className="flex gap-3 items-center">
                    <div className="doctor-avatar" style={{ width: 48, height: 48, fontSize: "1.1rem" }}>{initials(d.name)}</div>
                    <div>
                      <div className="doctor-name" style={{ fontSize: "1rem" }}>{d.name}</div>
                      <div className="text-muted text-sm">{d.specialization}</div>
                      {d.experience_years > 0 && <div className="doctor-exp">{d.experience_years} yrs exp</div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Choose Slot */}
        {step === 2 && (
          <div>
            <div className="flex items-center gap-3" style={{ marginBottom: 24 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>← Back</button>
              <h3>Choose a Slot – {selectedDoctor.name}</h3>
            </div>

            {/* Date picker */}
            <h4 style={{ marginBottom: 12, fontFamily: "DM Sans", fontWeight: 600, fontSize: "0.9rem" }}>Select Date</h4>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
              {next7.map((d) => {
                const iso = format(d, "yyyy-MM-dd");
                const sel = iso === selectedDate;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedDate(iso)}
                    style={{
                      padding: "10px 14px", borderRadius: 12, cursor: "pointer", fontFamily: "DM Sans, sans-serif",
                      border: sel ? "2px solid var(--teal)" : "2px solid var(--border)",
                      background: sel ? "var(--teal)" : "white",
                      color: sel ? "white" : "var(--text)", fontWeight: 600, fontSize: "0.8rem", lineHeight: 1.4,
                    }}
                  >
                    <div>{format(d, "EEE")}</div>
                    <div style={{ fontSize: "0.95rem" }}>{format(d, "d")}</div>
                  </button>
                );
              })}
              <input
                type="date"
                className="form-control"
                style={{ width: "auto" }}
                value={selectedDate}
                min={format(new Date(), "yyyy-MM-dd")}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <h4 style={{ marginBottom: 12, fontFamily: "DM Sans", fontWeight: 600, fontSize: "0.9rem" }}>Available Time Slots</h4>
            {slotsLoading ? (
              <div className="loading-center" style={{ minHeight: 100 }}><div className="spinner" /></div>
            ) : slots.length === 0 ? (
              <div className="empty-state" style={{ padding: "28px" }}>
                <div className="icon">📅</div>
                <h3>No slots available</h3>
                <p>Try a different date</p>
              </div>
            ) : (
              <div className="slot-grid" style={{ marginBottom: 24 }}>
                {slots.map((slot) => (
                  <button
                    key={slot.id}
                    className={`slot-btn ${selectedSlot?.id === slot.id ? "selected" : ""}`}
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot)}
                  >
                    {slot.start_time}<br />{slot.end_time}
                    {!slot.available && <div style={{ fontSize: "0.7rem", marginTop: 2, opacity: 0.7 }}>Booked</div>}
                  </button>
                ))}
              </div>
            )}

            <button
              className="btn btn-primary"
              disabled={!selectedSlot}
              onClick={() => setStep(3)}
            >
              Continue →
            </button>
          </div>
        )}

        {/* Step 3: Patient Details */}
        {step === 3 && (
          <div>
            <div className="flex items-center gap-3" style={{ marginBottom: 24 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setStep(2)}>← Back</button>
              <h3>Your Details</h3>
            </div>
            <div className="card" style={{ padding: "28px" }}>
              <div style={{ display: "grid", gap: 20 }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" placeholder="Enter your full name" value={form.patient_name} onChange={(e) => setForm({ ...form, patient_name: e.target.value })} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-control" type="email" placeholder="your@email.com" value={form.patient_email} onChange={(e) => setForm({ ...form, patient_email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-control" placeholder="Phone number" value={form.patient_phone} onChange={(e) => setForm({ ...form, patient_phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes / Symptoms</label>
                  <textarea className="form-control" rows={3} placeholder="Describe your symptoms or reason for visit…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button className="btn btn-primary" disabled={!form.patient_name} onClick={() => setStep(4)}>Review Booking →</button>
            </div>
          </div>
        )}

        {/* Step 4: Confirm */}
        {step === 4 && (
          <div>
            <div className="flex items-center gap-3" style={{ marginBottom: 24 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setStep(3)}>← Back</button>
              <h3>Confirm Your Booking</h3>
            </div>
            <div className="card" style={{ padding: "28px", marginBottom: 20 }}>
              <div style={{ display: "grid", gap: 14, fontSize: "0.95rem" }}>
                {[
                  ["Doctor", selectedDoctor.name],
                  ["Specialization", selectedDoctor.specialization],
                  ["Date", format(new Date(selectedDate + "T00:00:00"), "EEEE, MMMM d, yyyy")],
                  ["Time", `${selectedSlot.start_time} – ${selectedSlot.end_time}`],
                  ["Patient", form.patient_name],
                  form.patient_email && ["Email", form.patient_email],
                  form.patient_phone && ["Phone", form.patient_phone],
                  form.notes && ["Notes", form.notes],
                ].filter(Boolean).map(([label, value]) => (
                  <div key={label} style={{ display: "flex", gap: 16 }}>
                    <span style={{ width: 130, fontWeight: 600, color: "var(--text-muted)", fontSize: "0.85rem" }}>{label}</span>
                    <span style={{ fontWeight: 500 }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Booking…" : "✓ Confirm Appointment"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
