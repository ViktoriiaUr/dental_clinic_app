import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "../../styles/schedule.css";

function makeTimeSlots(startHour = 9, endHour = 17) {
    const slots = [];
    for (let h = startHour; h < endHour; h++) {
        slots.push(`${String(h).padStart(2, "0")}:00`);
        slots.push(`${String(h).padStart(2, "0")}:30`);
    }
    return slots;
}

function formatLocalDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${da}`;
}

function toMinutes(t) {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
}

function PatientSelect({ patients, onSelect }) {
    const [query, setQuery] = useState("");
    const filtered = patients.filter(
        p => p.name.toLowerCase().includes(query.toLowerCase()) || (p.email || "").toLowerCase().includes(query.toLowerCase())
    );

    return (
        <div className="patient-select">
            <input
                placeholder="Почніть вводити ім'я пацієнта..."
                value={query}
                onChange={e => setQuery(e.target.value)}
            />
            <div className="patient-list">
                {filtered.slice(0, 50).map(p => (
                    <div key={p.id} className="patient-item" onClick={() => onSelect(p)}>
                        <div className="p-name">{p.name}</div>
                        <div className="p-meta">{p.email || ""} {p.phone ? `• ${p.phone}` : ""}</div>
                    </div>
                ))}
                {filtered.length === 0 && <div className="no-results">Нічого не знайдено</div>}
            </div>
        </div>
    );
}

export default function DoctorSchedule() {
    const { id: doctorId, date: urlDate } = useParams();
    const navigate = useNavigate();

    const [date, setDate] = useState(urlDate ? new Date(urlDate) : new Date());
    const [loading, setLoading] = useState(false);
    const [workHours, setWorkHours] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [modalOpen, setModalOpen] = useState(null); // {type: "add", slotTime: "09:00" } or { type: "confirm", ... }

    const slots = makeTimeSlots();
    const dateStr = formatLocalDate(date);

    useEffect(() => {
        fetchSchedule();
        fetchPatients();
    }, [doctorId, dateStr]);

    async function fetchSchedule() {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/doctors/${doctorId}/schedule/${dateStr}`);
            const data = res.data || {};
            setWorkHours(data.work_hours || null);
            setAppointments(data.appointments || []);
        } catch (err) {
            console.error("Error fetching schedule:", err);
        } finally {
            setLoading(false);
        }
    }

    async function fetchPatients() {
        try {
            const res = await axiosClient.get(`/doctors/${doctorId}/patients-list`);
            setPatients(res.data || []);
        } catch (err) {
            console.error("Error fetching patients:", err);
        }
    }

    const appointmentMap = {};
    appointments.forEach(a => {
        let t = a.start_time;
        if (t && t.length > 5 && t.includes("T")) t = t.slice(11, 16);
        if (!appointmentMap[t]) appointmentMap[t] = a;
    });

    function isFuture(slotTime) {
        const dt = new Date(`${dateStr}T${slotTime}`);
        return dt.getTime() > Date.now();
    }

    function hasConflict(slotTime) {
        return !!appointmentMap[slotTime];
    }

    async function createAppointment(slotTime, patientId) {
        if (hasConflict(slotTime)) {
            alert("Цей слот уже зайнятий.");
            return;
        }
        try {
            await axiosClient.post(`/doctors/${doctorId}/appointments`, {
                doctor_id: doctorId,
                patient_id: patientId,
                start_time: `${dateStr} ${slotTime}`
            });
            setModalOpen(null);
            await fetchSchedule();
        } catch (err) {
            console.error("Error creating appointment:", err);
            alert("Не вдалося створити запис.");
        }
    }

    async function cancelAppointment(apptId) {
        try {
            await axiosClient.delete(`/doctors/${doctorId}/appointments/${apptId}`);
            setModalOpen(null);
            await fetchSchedule();
        } catch (err) {
            console.error("Error canceling appointment:", err);
            alert("Не вдалося скасувати запис.");
        }
    }

    function handleDateChange(d) {
        const newStr = formatLocalDate(d);
        navigate(`/doctors/${doctorId}/schedule/${newStr}`);
        setDate(d);
    }

    const withinWorkHours = slot => workHours && toMinutes(slot) >= toMinutes(workHours.start_time) && toMinutes(slot) < toMinutes(workHours.end_time);

    return (
        <div className="admin-schedule-page">
            <div className="admin-schedule-header">
                <h2>Ваш розклад на {dateStr}</h2>
                <DatePicker selected={date} dateFormat="yyyy-MM-dd" onChange={handleDateChange} />
            </div>

            {loading ? <p>Завантаження...</p> : (
                <div className="schedule-table-wrap">
                    <table className="schedule-table doctor-schedule">
                        <thead>
                            <tr>
                                <th>Час</th>
                                <th>Пацієнт</th>
                            </tr>
                        </thead>
                        <tbody>
                            {slots.map(slot => {
                                const appt = appointmentMap[slot];
                                const working = withinWorkHours(slot);

                                return (
                                    <tr key={slot}>
                                        <td className="time-cell">{slot}</td>
        
                                        {!working ? (
                                            <td className="cell-off">—</td>
                                        ) : appt ? (
                                            <td className="cell-booked-doctor">
                                                <div>
                                                    <div className="patient-name">{appt.patient_name}</div>
                                                    {!isFuture(slot) ? (
                                                        <div style={{ marginTop: '8px' }}>
                                                            <Link
                                                                to={`/doctors/${doctorId}/records/${appt.id}`}
                                                                className="btn-add"
                                                            >
                                                                Деталі
                                                            </Link>
                                                        </div>
                                                    ) : ((<button className="btn-small danger"
                                                        onClick={() => setModalOpen({
                                                            type: "confirmDelete",
                                                            appt
                                                        })}>Скасувати</button>)
                                                    )}</div>
                                            </td>
                                        ) : (
                                            <td className="cell-no-app">
                                                {isFuture(slot) ? (
                                                    <button
                                                        className="btn-small"
                                                        onClick={() =>
                                                            setModalOpen({
                                                                type: "add",
                                                                slotTime: slot
                                                            })
                                                        }
                                                    >
                                                        Записати на прийом
                                                    </button>
                                                ) : (
                                                    "Немає запису"
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {modalOpen && modalOpen.type === "add" && (
                <div className="modal-overlay" onClick={() => setModalOpen(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h3>Додати прийом - {modalOpen.slotTime}</h3>
                        <div className="form-row">
                            <label>Пацієнт (шукати за ім'ям)</label>
                            <PatientSelect patients={patients} onSelect={async (patient) =>
                                setModalOpen({
                                    type: "confirmCreate",
                                    slotTime: modalOpen.slotTime,
                                    patient
                                })} />
                        </div>
                        <div className="modal-actions">
                            <button className="btn-cancel" onClick={() => setModalOpen(null)}>Закрити</button>
                        </div>
                    </div>
                </div>
            )}

            {modalOpen && (modalOpen.type === "confirmCreate" || modalOpen.type === "confirmDelete") && (
                <div className="modal-overlay">
                    <div className="modal">
                        <p>
                            {modalOpen.type === "confirmCreate" && `Створити запис на ${modalOpen.slotTime} для ${modalOpen.patient.name}?`}
                            {modalOpen.type === "confirmDelete" && `Скасувати прийом для ${modalOpen.appt.patient_name}?`}
                        </p>
                        <div className="modal-actions">
                            {modalOpen.type === "confirmCreate" && <button className="btn-add" onClick={() => createAppointment(modalOpen.slotTime, modalOpen.patient.id)}>Так</button>}
                            {modalOpen.type === "confirmDelete" && <button className="btn-add" onClick={() => cancelAppointment(modalOpen.appt.id)}>Так</button>}
                            <button className="btn-cancel" onClick={() => setModalOpen(null)}>Ні</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}