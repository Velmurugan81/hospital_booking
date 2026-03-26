# MediBook – Hospital Appointment Booking System

A full-stack web application for booking doctor appointments.

**Stack:** React.js · Flask (Python) · PostgreSQL

---

## 🚀 Quick Setup

### Prerequisites
- Python 3.9+
- Node.js 18+
- PostgreSQL running locally

---

## Step 1 – Create the PostgreSQL Database

Open your PostgreSQL shell (psql) and run:

```sql
CREATE DATABASE hospital_db;
```

That's it. Tables are auto-created when you start the Flask backend.

---

## Step 2 – Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure database (edit .env if needed)
# Default: postgresql://postgres:postgres@localhost:5432/hospital_db
```

**Edit `.env`** if your PostgreSQL credentials differ:
```
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/hospital_db
```

**Start the backend:**
```bash
python app.py
```

Backend runs at: http://localhost:5000

---

## Step 3 – Frontend Setup

Open a **new terminal**:

```bash
cd frontend
npm install
npm start
```

Frontend runs at: http://localhost:3000

---

## Step 4 – Load Sample Data

1. Open http://localhost:3000
2. Click **"Load Sample Data"** on the Home page
3. This adds 5 doctors with time slots automatically

---

## 📋 API Documentation

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /doctors | List all doctors |
| POST | /doctors | Add a new doctor |
| GET | /doctors/:id | Get doctor details + slots |
| GET | /doctors/:id/slots?date=YYYY-MM-DD | Get available slots for a date |
| GET | /appointments | List all appointments (filterable) |
| POST | /appointments | Book an appointment |
| GET | /appointments/:id | Get single appointment |
| PUT | /appointments/:id/cancel | Cancel an appointment |
| POST | /seed | Load sample data |
| GET | /health | Health check |

### Filter Appointments
```
GET /appointments?doctor_id=1&date=2025-04-01&status=confirmed
```

### Book an Appointment (POST /appointments)
```json
{
  "patient_name": "John Doe",
  "patient_email": "john@example.com",
  "patient_phone": "9876543210",
  "doctor_id": 1,
  "appointment_date": "2025-04-01",
  "start_time": "09:00",
  "end_time": "09:30",
  "notes": "Chest pain"
}
```

---

## 🗄️ Database Schema

### doctors
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | |
| name | VARCHAR(100) | |
| specialization | VARCHAR(100) | |
| experience_years | INTEGER | |
| email | VARCHAR(120) | UNIQUE |
| phone | VARCHAR(20) | |
| created_at | TIMESTAMP | |

### time_slots
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | |
| doctor_id | INTEGER FK | → doctors.id |
| day_of_week | INTEGER | 0=Mon … 6=Sun |
| start_time | TIME | |
| end_time | TIME | |

### appointments
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | |
| patient_name | VARCHAR(100) | |
| patient_email | VARCHAR(120) | |
| patient_phone | VARCHAR(20) | |
| doctor_id | INTEGER FK | → doctors.id |
| appointment_date | DATE | |
| start_time | TIME | |
| end_time | TIME | |
| status | VARCHAR(20) | confirmed/cancelled |
| notes | TEXT | |
| created_at | TIMESTAMP | |
| | UNIQUE (doctor_id, appointment_date, start_time) | prevents double-booking |

---

## Assumptions Made

1. A "slot" is 30 minutes by default.
2. No authentication required (bonus feature can be added).
3. Time slots are defined per day-of-week (recurring weekly schedule).
4. Past dates cannot be booked.
5. Only one confirmed booking per doctor per time slot per date.
6. Cancellation frees the slot for rebooking.

---

## Pages

- `/` – Home with stats + seed button
- `/doctors` – Browse all doctors with search/filter
- `/doctors/:id` – Doctor detail with slot availability calendar
- `/book` – 4-step booking wizard
- `/appointments` – View & cancel appointments with filters
- `/admin` – Add/remove doctors and configure time slots
