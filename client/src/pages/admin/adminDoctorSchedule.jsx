import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css"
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

export default function AdminDoctorSchedule() {
    const { id, date } = useParams();
    const navigate = useNavigate();

    const initialDate = date ? new Date(date) : new Date();
    const [selectedDate, setSelectedDate] = useState(initialDate);

    const [loading, setLoading] = useState(false);
    const [workHours, setWorkHours] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [whStart, setWhStart] = useState("09:00");
    const [modal, setModal] = useState({ visible: false, action: "", time: "", patient: null });
    const [whEnd, setWhEnd] = useState("17:00");
    const [errorMsg, setErrorMsg] = useState(null);
    const slots = makeTimeSlots(9, 17);

    const dateStr = formatLocalDate(selectedDate);

    useEffect(() => {
        if (date) {
            const d = new Date(date);
            if (!isNaN(d)) setSelectedDate(d);
        }
    }, [date]);

    useEffect(() => {
        loadAll();
    }, [id, dateStr]);
    
    async function loadAll() {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/admin/doctors/${id}/schedule/${dateStr}`);
            const data = res.data || {};
            setWorkHours(data.work_hours || null);
            setAppointments(data.appointments || []);

            if (data.work_hours) {
                setWhStart(data.work_hours.start_time);
                setWhEnd(data.work_hours.end_time);
            }
            const p = await axiosClient.get("/admin/patients-list");
            setPatients(p.data || []);
        } catch (err) {
            console.error("loadAll error:", err);
            setErrorMsg("Не вдалося завантажити дані.");
        } finally {
            setLoading(false);
        }
    }

    function isFuture(slotTime) {
        const slotDateTime = new Date(`${dateStr}T${slotTime}`);
        return slotDateTime.getTime() > Date.now();
    }
    
    const appointmentMap = {};
    appointments.forEach(a => {
        let t = a.start_time;
        if (t && t.length > 5 && t.includes("T")) t = t.slice(11, 16);
        if (!appointmentMap[t]) appointmentMap[t] = a;
    });
    
    function hasConflict(slotTime) {
        return !!appointmentMap[slotTime];
    }

    async function createAppointment(slotTime, patientId) {
        if (hasConflict(slotTime)) {
            alert("Цей час уже зайнятий.");
            return;
        }

        try {
            const payload = [{
                time: slotTime,
                action: "create",
                doctor_id: id,
                date: dateStr,
                start_time: modal.time,
                patient_id: patientId
            }];

            await axiosClient.put(`/admin/doctors/${id}/schedule/${dateStr}`, payload);
            await loadAll();
        } catch (err) {
            console.error("createAppointment error:", err);
            alert("Помилка при створенні прийому.");
        }
    }

    async function cancelAppointment(slotTime) {
        if (!appointmentMap[slotTime]) return;
        const payload = [{
            time: slotTime,
            action: "delete"
        }];

        try {
            await axiosClient.put(`/admin/doctors/${id}/schedule/${dateStr}`, payload);
            await loadAll();
        } catch (err) {
            console.error("cancelAppointment error:", err);
            alert("Помилка при скасуванні.");
        }
    }
    
    async function saveWorkHours() {
        if (!whStart || !whEnd) {
            alert("Вкажіть початок та кінець робочого часу.");
            return;
        }
        if (toMinutes(whStart) >= toMinutes(whEnd)) {
            alert("Час початку має бути меншим за час кінця.");
            return;
        }
        try {
            await axiosClient.put(`/admin/doctors/${id}/work-hours`, {
                date: dateStr,
                start_time: whStart,
                end_time: whEnd
            });
            setModalOpen(false);
            await loadAll();
        } catch (err) {
            console.error("saveWorkHours error:", err);
            alert("Помилка при збереженні годин роботи (перевірте права БД).");
        }
    }
    
    function canEditWorkHours() {
        const today = new Date();
        const d = new Date(dateStr);
        today.setHours(0, 0, 0, 0);
        d.setHours(0, 0, 0, 0);
        return d.getTime() >= today.getTime();
    }

    function closeModal() {
        setModal({ visible: false, action: "", time: "", patient: null });
    }

    async function confirmAction() {
        try {
            if (modal.action === "delete") {
                await cancelAppointment(modal.time);
            }

            if (modal.action === "create") {
                await createAppointment(modal.time, modal.patient.id);
            }

            await loadAll();
        } catch (err) {
            console.error(err);
        } finally {
            closeModal();
        }
    }
    
    return (
        <div className="admin-schedule-page">
            <div className="admin-schedule-header">
            <h2>Персональний розклад лікаря {id}</h2>
        
            <DatePicker
                selected={selectedDate}
                onChange={(d) => {
                    setSelectedDate(d);
                    const newDateStr = formatLocalDate(d);
                    navigate(`/admin/doctors/${id}/schedule/${newDateStr}`);
                }}
                dateFormat="yyyy-MM-dd"
                />
                </div>
                        
            <div className="button-row">
                <button className="btn" onClick={() => navigate(`/admin/schedule/${dateStr}`)}>
                    Назад до загального розкладу
                </button>
                <button className="btn" onClick={() => setModalOpen({ type: "workHours" })}
                    disabled={!canEditWorkHours()}
                    title={canEditWorkHours() ? "" : "Редагування годин доступне лише для сьогоднішньої або майбутньої дати"}
                >
                    Змінити години роботи
                </button>
            </div>

            {loading ? <p>Завантаження...</p> : (
                <>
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
                                    const withinWork = workHours ? (toMinutes(slot) >= toMinutes(workHours.start_time) && toMinutes(slot) < toMinutes(workHours.end_time)) : false;
                                    const future = isFuture(slot);

                                    return (
                                        <tr key={slot}>
                                            <td className="time-cell">{slot}</td>
                                            <td className={
                                                !withinWork ? "cell-off" : appt ? "cell-booked-doctor" : "cell-free-doctor"
                                            }>
                                                {!withinWork && "—"}

                                                {withinWork && appt && (
                                                    <div className="appt-block">
                                                        <div className="patient-name">{appt.patient_name}</div>
                                                        {future && <button className="btn-small danger" onClick={() => setModal({
                                                            visible: true,
                                                            action: "delete",
                                                            time: slot,
                                                            patient: appt
                                                        })}>Скасувати</button>}
                                                    </div>
                                                )}

                                                {withinWork && !appt && future && (
                                                    <button className="btn-small" onClick={() => setModalOpen({
                                                        type: "add", slotTime: slot
                                                    })}>Записати на прийом</button>
                                                )}

                                                {withinWork && !appt && !future && <span>Немає запису</span>}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
          
            {modalOpen && modalOpen.type === "workHours" && (
                <div className="modal-overlay" onClick={() => setModalOpen(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Змінити години роботи — {dateStr}</h3>

                        <div className="form-row">
                            <label>Початок</label>
                            <input type="time" value={whStart} onChange={e => setWhStart(e.target.value)} />
                        </div>
                        <div className="form-row">
                            <label>Кінець</label>
                            <input type="time" value={whEnd} onChange={e => setWhEnd(e.target.value)} />
                        </div>
                        <div className="modal-actions">
                            <button className="btn-add" onClick={saveWorkHours}>Зберегти</button>
                            <button className="btn-cancel" onClick={() => setModalOpen(false)}>Закрити</button>
                        </div>
                    </div>
                </div>
            )}

            {modalOpen && modalOpen.type === "add" && (
                <div className="modal-overlay" onClick={() => setModalOpen(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Додати прийом - {modalOpen.slotTime}</h3>

                        <div className="form-row">
                            <label>Пацієнт (шукати за ім'ям)</label>
                            <PatientSelect patients={patients} onSelect={async (patient) => {
                                if (hasConflict(modalOpen.slotTime)) {
                                    alert("Цей слот вже зайнятий.");
                                    return;
                                }
                                setModalOpen(false);
                                setModal({
                                    visible: true,
                                    action: "create",
                                    time: modalOpen.slotTime,
                                    patient
                                });
                            }} />
                        </div>

                        <div className="modal-actions">
                            <button className="btn-cancel" onClick={() => setModalOpen(false)}>Закрити</button>
                        </div>
                    </div>
                </div>
            )}

            {modal.visible && (
                <div className="modal-overlay">
                    <div className="modal">
                        <p>
                            {modal.action === "delete" && `Ви хочете скасувати прийом (${modal.patient.patient_name})?`}
                            {modal.action === "create" && `Ви хочете записати пацієнта на прийом?`}
                        </p>
                        <div className="modal-actions">
                            <button className="btn-add" onClick={confirmAction}>Так</button>
                            <button className="btn-cancel" onClick={closeModal}>Ні</button>
                        </div>
                    </div>
                </div>
            )}

            {errorMsg && <div className="error">{errorMsg}</div>}
        </div>
    );
}

function PatientSelect({ patients, onSelect }) {
    const [query, setQuery] = useState("");
    const filtered = patients.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || (p.email || "").toLowerCase().includes(query.toLowerCase()));

    return (
        <div className="patient-select">
            <input placeholder="Почніть вводити ім'я пацієнта..." value={query} onChange={e => setQuery(e.target.value)} />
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