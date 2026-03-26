from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, date, time
import os
from dotenv import load_dotenv


load_dotenv()
import pymysql
pymysql.install_as_MySQLdb()

app = Flask(__name__)
CORS(app)

# Database config
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://root:12345678@localhost:3306/hospital_db"
)
app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URL
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)

# ─────────────── MODELS ───────────────

class Doctor(db.Model):
    __tablename__ = "doctors"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    specialization = db.Column(db.String(100), nullable=False)
    experience_years = db.Column(db.Integer, default=0)
    email = db.Column(db.String(120), unique=True)
    phone = db.Column(db.String(13))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    slots = db.relationship("TimeSlot", backref="doctor", lazy=True, cascade="all, delete-orphan")
    appointments = db.relationship("Appointment", backref="doctor", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "specialization": self.specialization,
            "experience_years": self.experience_years,
            "email": self.email,
            "phone": self.phone,
        }


class TimeSlot(db.Model):
    __tablename__ = "time_slots"
    id = db.Column(db.Integer, primary_key=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctors.id"), nullable=False)
    day_of_week = db.Column(db.Integer, nullable=False)  # 0=Mon … 6=Sun
    start_time = db.Column(db.Time, nullable=False)
    end_time = db.Column(db.Time, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "doctor_id": self.doctor_id,
            "day_of_week": self.day_of_week,
            "start_time": self.start_time.strftime("%H:%M"),
            "end_time": self.end_time.strftime("%H:%M"),
        }


class Appointment(db.Model):
    __tablename__ = "appointments"
    id = db.Column(db.Integer, primary_key=True)
    patient_name = db.Column(db.String(100), nullable=False)
    patient_email = db.Column(db.String(120))
    patient_phone = db.Column(db.String(20))
    doctor_id = db.Column(db.Integer, db.ForeignKey("doctors.id"), nullable=False)
    appointment_date = db.Column(db.Date, nullable=False)
    start_time = db.Column(db.Time, nullable=False)
    end_time = db.Column(db.Time, nullable=False)
    status = db.Column(db.String(20), default="confirmed")  # confirmed / cancelled
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint("doctor_id", "appointment_date", "start_time",
                            name="uq_doctor_date_slot"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "patient_name": self.patient_name,
            "patient_email": self.patient_email,
            "patient_phone": self.patient_phone,
            "doctor_id": self.doctor_id,
            "doctor_name": self.doctor.name if self.doctor else None,
            "doctor_specialization": self.doctor.specialization if self.doctor else None,
            "appointment_date": self.appointment_date.isoformat(),
            "start_time": self.start_time.strftime("%H:%M"),
            "end_time": self.end_time.strftime("%H:%M"),
            "status": self.status,
            "notes": self.notes,
            "created_at": self.created_at.isoformat(),
        }


# ─────────────── DOCTOR ROUTES ───────────────

@app.route("/doctors", methods=["GET"])
def get_doctors():
    doctors = Doctor.query.all()
    return jsonify([d.to_dict() for d in doctors])


@app.route("/doctors", methods=["POST"])
def create_doctor():
    data = request.get_json()
    if not data or not data.get("name") or not data.get("specialization"):
        return jsonify({"error": "name and specialization are required"}), 400

    doctor = Doctor(
        name=data["name"],
        specialization=data["specialization"],
        experience_years=data.get("experience_years", 0),
        email=data.get("email"),
        phone=data.get("phone"),
    )
    db.session.add(doctor)

    # Add time slots if provided
    for slot in data.get("slots", []):
        ts = TimeSlot(
            doctor=doctor,
            day_of_week=slot["day_of_week"],
            start_time=datetime.strptime(slot["start_time"], "%H:%M").time(),
            end_time=datetime.strptime(slot["end_time"], "%H:%M").time(),
        )
        db.session.add(ts)

    db.session.commit()
    return jsonify(doctor.to_dict()), 201


@app.route("/doctors/<int:doctor_id>", methods=["GET"])
def get_doctor(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    data = doctor.to_dict()
    data["slots"] = [s.to_dict() for s in doctor.slots]
    return jsonify(data)


@app.route("/doctors/<int:doctor_id>", methods=["PUT"])
def update_doctor(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    data = request.get_json()
    for field in ["name", "specialization", "experience_years", "email", "phone"]:
        if field in data:
            setattr(doctor, field, data[field])
    db.session.commit()
    return jsonify(doctor.to_dict())


@app.route("/doctors/<int:doctor_id>", methods=["DELETE"])
def delete_doctor(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    db.session.delete(doctor)
    db.session.commit()
    return jsonify({"message": "Doctor deleted"})


@app.route("/doctors/<int:doctor_id>/slots", methods=["GET"])
def get_available_slots(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    date_str = request.args.get("date")
    if not date_str:
        return jsonify({"error": "date query param required (YYYY-MM-DD)"}), 400

    try:
        query_date = date.fromisoformat(date_str)
    except ValueError:
        return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 400

    day_of_week = query_date.weekday()
    doctor_slots = TimeSlot.query.filter_by(
        doctor_id=doctor_id, day_of_week=day_of_week
    ).all()

    # Get already booked slots for that date
    booked = Appointment.query.filter_by(
        doctor_id=doctor_id,
        appointment_date=query_date,
        status="confirmed",
    ).all()
    booked_times = {a.start_time for a in booked}

    available = []
    for slot in doctor_slots:
        available.append({
            **slot.to_dict(),
            "available": slot.start_time not in booked_times,
        })

    return jsonify(available)


# ─────────────── APPOINTMENT ROUTES ───────────────

@app.route("/appointments", methods=["GET"])
def get_appointments():
    q = Appointment.query
    doctor_id = request.args.get("doctor_id")
    date_str = request.args.get("date")
    status = request.args.get("status")

    if doctor_id:
        q = q.filter_by(doctor_id=int(doctor_id))
    if date_str:
        try:
            q = q.filter_by(appointment_date=date.fromisoformat(date_str))
        except ValueError:
            return jsonify({"error": "Invalid date format"}), 400
    if status:
        q = q.filter_by(status=status)

    appointments = q.order_by(
        Appointment.appointment_date.desc(),
        Appointment.start_time.asc()
    ).all()
    return jsonify([a.to_dict() for a in appointments])


@app.route("/appointments", methods=["POST"])
def create_appointment():
    data = request.get_json()
    required = ["patient_name", "doctor_id", "appointment_date", "start_time", "end_time"]
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"{field} is required"}), 400

    try:
        appt_date = date.fromisoformat(data["appointment_date"])
    except ValueError:
        return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 400

    if appt_date < date.today():
        return jsonify({"error": "Cannot book appointments in the past"}), 400

    try:
        start = datetime.strptime(data["start_time"], "%H:%M").time()
        end = datetime.strptime(data["end_time"], "%H:%M").time()
    except ValueError:
        return jsonify({"error": "Invalid time format. Use HH:MM"}), 400

    # Check doctor exists
    doctor = Doctor.query.get(data["doctor_id"])
    if not doctor:
        return jsonify({"error": "Doctor not found"}), 404

    # Check conflict (DB unique constraint also guards this)
    conflict = Appointment.query.filter_by(
        doctor_id=data["doctor_id"],
        appointment_date=appt_date,
        start_time=start,
        status="confirmed",
    ).first()
    if conflict:
        return jsonify({"error": "This time slot is already booked"}), 409

    appt = Appointment(
        patient_name=data["patient_name"],
        patient_email=data.get("patient_email"),
        patient_phone=data.get("patient_phone"),
        doctor_id=data["doctor_id"],
        appointment_date=appt_date,
        start_time=start,
        end_time=end,
        notes=data.get("notes"),
    )
    db.session.add(appt)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Booking conflict – slot already taken"}), 409

    return jsonify(appt.to_dict()), 201


@app.route("/appointments/<int:appt_id>", methods=["GET"])
def get_appointment(appt_id):
    appt = Appointment.query.get_or_404(appt_id)
    return jsonify(appt.to_dict())


@app.route("/appointments/<int:appt_id>/cancel", methods=["PUT"])
def cancel_appointment(appt_id):
    appt = Appointment.query.get_or_404(appt_id)
    appt.status = "cancelled"
    db.session.commit()
    return jsonify(appt.to_dict())


# ─────────────── SEED DATA ───────────────

@app.route("/seed", methods=["POST"])
def seed():
    if Doctor.query.count() > 0:
        return jsonify({"message": "Already seeded"}), 200

    doctors_data = [
        {"name": "Dr. Priya Sharma", "specialization": "Cardiologist", "experience_years": 12, "email": "priya@hospital.com", "phone": "9876543210"},
        {"name": "Dr. Arjun Mehta", "specialization": "Neurologist", "experience_years": 8, "email": "arjun@hospital.com", "phone": "9876543211"},
        {"name": "Dr. Kavya Reddy", "specialization": "Pediatrician", "experience_years": 10, "email": "kavya@hospital.com", "phone": "9876543212"},
        {"name": "Dr. Rohit Nair", "specialization": "Orthopedic", "experience_years": 15, "email": "rohit@hospital.com", "phone": "9876543213"},
        {"name": "Dr. Sneha Patel", "specialization": "Dermatologist", "experience_years": 6, "email": "sneha@hospital.com", "phone": "9876543214"},
    ]

    default_slots = [
        {"day_of_week": 0, "start_time": "09:00", "end_time": "09:30"},
        {"day_of_week": 0, "start_time": "09:30", "end_time": "10:00"},
        {"day_of_week": 0, "start_time": "10:00", "end_time": "10:30"},
        {"day_of_week": 0, "start_time": "10:30", "end_time": "11:00"},
        {"day_of_week": 0, "start_time": "14:00", "end_time": "14:30"},
        {"day_of_week": 0, "start_time": "14:30", "end_time": "15:00"},
        {"day_of_week": 1, "start_time": "09:00", "end_time": "09:30"},
        {"day_of_week": 1, "start_time": "09:30", "end_time": "10:00"},
        {"day_of_week": 1, "start_time": "11:00", "end_time": "11:30"},
        {"day_of_week": 2, "start_time": "10:00", "end_time": "10:30"},
        {"day_of_week": 2, "start_time": "10:30", "end_time": "11:00"},
        {"day_of_week": 3, "start_time": "09:00", "end_time": "09:30"},
        {"day_of_week": 3, "start_time": "15:00", "end_time": "15:30"},
        {"day_of_week": 4, "start_time": "09:00", "end_time": "09:30"},
        {"day_of_week": 4, "start_time": "11:00", "end_time": "11:30"},
    ]

    for d in doctors_data:
        doc = Doctor(**d)
        db.session.add(doc)
        for s in default_slots:
            ts = TimeSlot(
                doctor=doc,
                day_of_week=s["day_of_week"],
                start_time=datetime.strptime(s["start_time"], "%H:%M").time(),
                end_time=datetime.strptime(s["end_time"], "%H:%M").time(),
            )
            db.session.add(ts)

    db.session.commit()
    return jsonify({"message": "Seeded successfully"})


# ─────────────── INIT ───────────────

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)
