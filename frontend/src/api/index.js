import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000",
  headers: { "Content-Type": "application/json" },
});

export const getDoctors = () => api.get("/doctors");
export const getDoctor = (id) => api.get(`/doctors/${id}`);
export const createDoctor = (data) => api.post("/doctors", data);
export const updateDoctor = (id, data) => api.put(`/doctors/${id}`, data);
export const deleteDoctor = (id) => api.delete(`/doctors/${id}`);
export const getDoctorSlots = (id, date) =>
  api.get(`/doctors/${id}/slots?date=${date}`);

export const getAppointments = (params) =>
  api.get("/appointments", { params });
export const createAppointment = (data) => api.post("/appointments", data);
export const cancelAppointment = (id) =>
  api.put(`/appointments/${id}/cancel`);

export const seedData = () => api.post("/seed");

export default api;
