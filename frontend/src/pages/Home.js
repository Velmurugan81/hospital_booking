import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDoctors, getAppointments, seedData } from "../api";
import { useToast } from "../components/Toast";

export default function Home() {
  const [stats, setStats] = useState({ doctors: 0, appointments: 0, confirmed: 0 });
  const [seeding, setSeeding] = useState(false);
  const toast = useToast();

  useEffect(() => {
    Promise.all([getDoctors(), getAppointments()]).then(([d, a]) => {
      setStats({
        doctors: d.data.length,
        appointments: a.data.length,
        confirmed: a.data.filter((x) => x.status === "confirmed").length,
      });
    });
  }, []);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedData();
      toast("Sample doctors & slots added!", "success");
      const [d, a] = await Promise.all([getDoctors(), getAppointments()]);
      setStats({ doctors: d.data.length, appointments: a.data.length, confirmed: a.data.filter(x => x.status === "confirmed").length });
    } catch {
      toast("Already seeded or error", "error");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h2>Welcome to VEL- Hospital</h2>
          <p>Book doctor appointments quickly and securely</p>
        </div>
      </div>

      <div className="container" style={{ padding: "40px 24px" }}>
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-value">{stats.doctors}</div>
            <div className="stat-label">Registered Doctors</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.appointments}</div>
            <div className="stat-label">Total Appointments</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.confirmed}</div>
            <div className="stat-label">Confirmed Bookings</div>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: 32 }}>
          {[
            { icon: "👨‍⚕️", title: "Browse Doctors", desc: "View all specialists and their available slots", to: "/doctors", cta: "View Doctors" },
            { icon: "📅", title: "Book Appointment", desc: "Select a doctor, choose a time, confirm in seconds", to: "/book", cta: "Book Now" },
            { icon: "📋", title: "My Appointments", desc: "View and manage all your upcoming appointments", to: "/appointments", cta: "View Appointments" },
          ].map((f) => (
            <div className="card" key={f.title} style={{ padding: "28px 24px" }}>
              <div style={{ fontSize: "2.2rem", marginBottom: 12 }}>{f.icon}</div>
              <h3 style={{ marginBottom: 8, fontSize: "1.15rem" }}>{f.title}</h3>
              <p className="text-muted" style={{ marginBottom: 20 }}>{f.desc}</p>
              <Link to={f.to} className="btn btn-outline btn-sm">{f.cta} →</Link>
            </div>
          ))}
        </div>

        {stats.doctors === 0 && (
          <div className="card" style={{ padding: "28px 24px", textAlign: "center" }}>
            <div style={{ fontSize: "2rem", marginBottom: 12 }}>🚀</div>
            <h3 style={{ marginBottom: 8 }}>Get Started with Sample Data</h3>
            <p className="text-muted" style={{ marginBottom: 20 }}>
              Load 5 sample doctors with pre-configured time slots to explore the app.
            </p>
            <button className="btn btn-primary" onClick={handleSeed} disabled={seeding}>
              {seeding ? "Loading..." : "Load Sample Data"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
