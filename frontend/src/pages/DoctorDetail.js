import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getDoctor, getDoctorSlots } from "../api";
import { format, addDays } from "date-fns";

const DAY_NAMES = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

export default function DoctorDetail() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    getDoctor(id).then((r) => { setDoctor(r.data); setLoading(false); });
  }, [id]);

  useEffect(() => {
    if (!selectedDate) return;
    setSlotsLoading(true);
    getDoctorSlots(id, selectedDate)
      .then((r) => setSlots(r.data))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [id, selectedDate]);

  const next7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!doctor) return <div className="empty-state"><h3>Doctor not found</h3></div>;

  const initials = doctor.name.split(" ").map(w => w[0]).slice(0,2).join("");
  const avail = slots.filter(s => s.available);
  const booked = slots.filter(s => !s.available);

  return (
    <div>
      <div className="page-header">
        <div className="container flex items-center gap-4" style={{ flexWrap: "wrap" }}>
          <div className="doctor-avatar" style={{ width: 72, height: 72, fontSize: "1.8rem", borderRadius: 20 }}>{initials}</div>
          <div>
            <h2>{doctor.name}</h2>
            <p>{doctor.specialization}{doctor.experience_years ? ` · ${doctor.experience_years} yrs exp` : ""}</p>
          </div>
          <div style={{ marginLeft: "auto" }}>
            <Link to={`/book?doctorId=${doctor.id}`} className="btn btn-primary">Book Appointment →</Link>
          </div>
        </div>
      </div>

      <div className="container" style={{ padding: "32px 24px" }}>
        {/* Date selector */}
        <h3 style={{ marginBottom: 16 }}>Check Available Slots</h3>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 24 }}>
          {next7.map((d) => {
            const iso = format(d, "yyyy-MM-dd");
            const isSelected = iso === selectedDate;
            return (
              <button
                key={iso}
                onClick={() => setSelectedDate(iso)}
                style={{
                  padding: "10px 16px", borderRadius: 12, cursor: "pointer", fontFamily: "DM Sans, sans-serif",
                  border: isSelected ? "2px solid var(--teal)" : "2px solid var(--border)",
                  background: isSelected ? "var(--teal)" : "white",
                  color: isSelected ? "white" : "var(--text)",
                  fontWeight: 600, fontSize: "0.82rem", lineHeight: 1.4,
                  transition: "all 0.15s",
                }}
              >
                <div>{format(d, "EEE")}</div>
                <div style={{ fontSize: "1rem" }}>{format(d, "d")}</div>
                <div style={{ fontSize: "0.72rem", opacity: 0.8 }}>{format(d, "MMM")}</div>
              </button>
            );
          })}
        </div>

        {slotsLoading ? (
          <div className="loading-center" style={{ minHeight: 120 }}><div className="spinner" /></div>
        ) : slots.length === 0 ? (
          <div className="empty-state" style={{ padding: "32px" }}>
            <div className="icon">📅</div>
            <h3>No slots on this day</h3>
            <p>Doctor doesn't work on this day</p>
          </div>
        ) : (
          <div className="card" style={{ padding: "24px" }}>
            <div style={{ marginBottom: 20 }}>
              <span style={{ fontWeight: 600 }}>{format(new Date(selectedDate + "T00:00:00"), "EEEE, MMMM d")}</span>
              {" · "}
              <span className="text-muted">{avail.length} available, {booked.length} booked</span>
            </div>
            <div className="slot-grid">
              {slots.map((slot) => (
                <div key={slot.id} style={{
                  padding: "10px 8px", borderRadius: 10, textAlign: "center",
                  border: `2px solid ${slot.available ? "var(--teal)" : "var(--border)"}`,
                  background: slot.available ? "#e6f7f5" : "#f9f7f3",
                  color: slot.available ? "var(--teal)" : "var(--text-muted)",
                  fontSize: "0.82rem", fontWeight: 600,
                }}>
                  {slot.start_time} – {slot.end_time}
                  <div style={{ fontSize: "0.72rem", marginTop: 3, fontWeight: 400 }}>
                    {slot.available ? "Available ✓" : "Booked"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6">
          <h3 style={{ marginBottom: 16 }}>Weekly Schedule</h3>
          <div className="card" style={{ padding: "24px" }}>
            {doctor.slots && doctor.slots.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[0,1,2,3,4,5,6].map(day => {
                  const daySlots = doctor.slots.filter(s => s.day_of_week === day);
                  if (daySlots.length === 0) return null;
                  return (
                    <div key={day} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{ width: 90, fontWeight: 600, fontSize: "0.85rem", color: "var(--text-muted)" }}>{DAY_NAMES[day]}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {daySlots.map(s => (
                          <span key={s.id} className="badge badge-teal">{s.start_time}–{s.end_time}</span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted">No scheduled slots configured</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
