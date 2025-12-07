import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import "../../styles/schedule.css";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

function formatLocalDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${da}`;
}

function makeTimeSlots(startHour = 9, endHour = 17) {
    const slots = [];
    for (let h = startHour; h < endHour; h++) {
        slots.push(`${String(h).padStart(2, "0")}:00`);
        slots.push(`${String(h).padStart(2, "0")}:30`);
    }
    return slots;
}

export default function AdminSchedule() {
    const { date: urlDate } = useParams();
    const navigate = useNavigate();

    const [date, setDate] = useState(urlDate ? new Date(urlDate) : new Date());
    const [data, setData] = useState({ doctors: [], work_hours: [], appointments: [] });
    const [loading, setLoading] = useState(false);

    const dateStr = formatLocalDate(date);
    const slots = makeTimeSlots();

    async function fetchSchedule(dateStr) {
        try {
            setLoading(true);
            const res = await axiosClient.get(`/admin/schedule/${dateStr}`);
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

    const doctors = [...(data.doctors || [])].sort((a, b) => a.id - b.id);
    const workHours = data.work_hours || [];
    const appointments = data.appointments || [];

    const workHoursMap = {};
    workHours.forEach(w => {
        if (!w.doctor_id) return;
        workHoursMap[w.doctor_id] = w;
    });

    function toMinutes(t) {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
}

    function isWithinWorkHours(doctorId, time) {
        const wh = workHoursMap[doctorId];
        if (!wh || !wh.start_time || !wh.end_time) return false;
        return (
            toMinutes(time) >= toMinutes(wh.start_time) &&
            toMinutes(time) < toMinutes(wh.end_time)
        );
    }

    const appointmentMap = {};
    appointments.forEach(a => {
        if (!a.doctor_id || !a.start_time) return;
        if (!appointmentMap[a.start_time]) appointmentMap[a.start_time] = {};
        appointmentMap[a.start_time][a.doctor_id] = a;
    });

    const numDoctorColumns = doctors.length;
    const doctorColumnWidth = numDoctorColumns > 0 ? `calc((100% - 90px) / ${numDoctorColumns})` : 'auto';


    function handleDateChange(d) {
        const newDateStr = formatLocalDate(d);
        navigate(`/admin/schedule/${newDateStr}`);  
    }

    function handleDoctorClick(docId) {
        navigate(`/admin/doctors/${docId}/schedule/${dateStr}`);
    }

    return (
        <div className="admin-schedule-page">

            <div className="admin-schedule-header">
                <h2>Розклад лікарів на {dateStr}</h2>

                <DatePicker
                    selected={date}
                    dateFormat="yyyy-MM-dd"
                    onChange={handleDateChange}
                />
            </div>

            {loading ? <p>Завантаження...</p> : (
                <div className="schedule-table-wrap">
                    <table className="schedule-table">
                        <thead>
                            <tr>
                                <th>Час</th>
                                {doctors.map(doc => (
                                    <th key={doc.id}
                                        className="doctor-header"
                                        style={{ width: doctorColumnWidth }}
                                        onClick={() => handleDoctorClick(doc.id)}
                                        title="Перейти до персонального графіку"
                                    >
                                        {doc.name}
                                    </th>
                                ))}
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

                                        if (!working) return <td key={key} className="cell-off">—</td>;
                                        if (appt) return <td key={key} className="cell-booked">{appt.patient_name}</td>;
                                        return <td key={key} className="cell-free">Немає запису</td>;
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {doctors.length === 0 && <p>Немає лікарів у системі.</p>}
                </div>
            )}

        </div>
    );
}