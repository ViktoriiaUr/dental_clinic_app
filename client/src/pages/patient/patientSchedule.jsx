import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

export default function PatientSchedule() {
    const { id: patientId, date: urlDate } = useParams();
    const navigate = useNavigate();
    const [date, setDate] = useState(urlDate ? new Date(urlDate) : new Date());
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ doctors: [], work_hours: [], appointments: [] });
    const [modal, setModal] = useState({ visible: false, doctor: null, time: null });

    const slots = makeTimeSlots();
    const dateStr = formatLocalDate(date);

    async function fetchSchedule(dateStr) {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/patients/${patientId}/schedule/${dateStr}`);
            setData(res.data || { doctors: [], work_hours: [], appointments: [] });
        } catch (err) {
            console.error("Error loading schedule:", err);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!urlDate) return;
        const newDate = new Date(urlDate);
        if (!isNaN(newDate)) {
            setDate(newDate);
        }
    }, [urlDate]);
    
    useEffect(() => {
        fetchSchedule(dateStr);
    }, [dateStr]);

    function isFuture(time) {
        const slotDateTime = new Date(`${dateStr}T${time}`);
        return slotDateTime.getTime() > Date.now();
    }

    const doctors = [...(data.doctors || [])].sort((a, b) => a.id - b.id);
    const workHoursMap = {};
    (data.work_hours || []).forEach(w => { workHoursMap[w.doctor_id] = w; });

    function isWithinWorkHours(doctorId, time) {
        const wh = workHoursMap[doctorId];
        if (!wh) return false;
        return toMinutes(time) >= toMinutes(wh.start_time) &&
            toMinutes(time) < toMinutes(wh.end_time);
    }

    const appointmentMap = {};
    (data.appointments || []).forEach(a => {
        if (!appointmentMap[a.start_time]) appointmentMap[a.start_time] = {};
        appointmentMap[a.start_time][a.doctor_id] = a;
    });

    function handleDateChange(d) {
        const newDateStr = formatLocalDate(d);
        navigate(`/patients/${patientId}/schedule/${newDateStr}`);
        setDate(d);
    }

    function openModal(doctor, time) {
        setModal({ visible: true, doctor, time });
    }

    function closeModal() {
        setModal({ visible: false, doctor: null, time: null });
    }

    async function confirmAppointment() {
        try {
            await axiosClient.post(`/patients/${patientId}/appointments`, {
                patient_id: patientId,
                doctor_id: modal.doctor.id,
                start_time: `${dateStr} ${modal.time}`
            });
            closeModal();
            await fetchSchedule(dateStr);
        } catch (err) {
            console.error("Error creating appointment:", err);
            alert("Не вдалося записатися на прийом.");
        }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (
        <div className="admin-schedule-page">
            <div className="admin-schedule-header">
                <h2>Розклад лікарів на {dateStr}</h2>
                <DatePicker
                    selected={date}
                    dateFormat="yyyy-MM-dd"
                    onChange={handleDateChange}
                    minDate={today}
                />
            </div>
            {loading ? <p>Завантаження...</p> : (
                <div className="schedule-table-wrap">
                    <table className="schedule-table">
                        <thead>
                            <tr>
                                <th>Час</th>
                                {doctors.map(doc =>
                                    <th key={doc.id}>{doc.name}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {slots.map(time => (
                                <tr key={time}>
                                    <td className="time-cell">{time}</td>
                                    {doctors.map(doc => {
                                        const appt = appointmentMap[time]?.[doc.id];
                                        const working = isWithinWorkHours(doc.id, time);
                                        const key = `${doc.id}_${time}`;

                                        if (!working)
                                            return <td key={key} className="cell-off">—</td>;
                                        if (appt) {
                                            if (appt.patient_id=== Number(patientId))
                                                return <td key={key} className="cell-booked-me">Ви записані</td>;
                                            return <td key={key} className="cell-booked">Лікар зайнятий</td>;
                                        }
                                        return (
                                            <td key={key} className="cell-free">
                                                {isFuture(time) ? (
                                                    <button className="btn-small" onClick={() => openModal(doc, time)}>Записатися</button>
                                                ) : "—"}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {modal.visible && (
                <div className="modal-overlay">
                    <div className="modal">
                        <p>Ви хочете записатися на прийом?</p>
                        <div className="modal-actions">
                            <button className="btn-add" onClick={confirmAppointment}>Так</button>
                            <button className="btn-cancel" onClick={closeModal}>Ні</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}