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

export default function GuestSchedule() {
    const { date: urlDate } = useParams();
    const navigate = useNavigate();
    const [date, setDate] = useState(urlDate ? new Date(urlDate) : new Date());
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ doctors: [], work_hours: [], appointments: [] });

    const slots = makeTimeSlots();
    const dateStr = formatLocalDate(date);

    async function fetchSchedule(dateStr) {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/guest/schedule/${dateStr}`);
            console.log(res.data);
            setData(res.data || { doctors: [], work_hours: [], appointments: [] });
        } catch (err) {
            console.error("Error loading schedule:", err);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!urlDate) return;
        if (urlDate) {
            const newDate = new Date(urlDate);
            if (!isNaN(newDate)) setDate(newDate);
        }
    }, [urlDate]);

    useEffect(() => {
        fetchSchedule(dateStr);
    }, [dateStr]);

    const doctors = [...(data.doctors || [])].sort((a, b) => a.id - b.id);

    const workHoursMap = {};
    (data.work_hours || []).forEach(w => {
        workHoursMap[w.doctor_id] = w;
    });

    const appointments = data.appointments || [];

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


    function handleDateChange(d) {
        const newDateStr = formatLocalDate(d);
        navigate(`/guest/schedule/${newDateStr}`);
        setDate(d);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (
        <div className="admin-schedule-page">
            <div className="admin-schedule-header">
                <h2>Розклад прийому на {dateStr}</h2>
                <DatePicker
                    selected={date}
                    dateFormat="yyyy-MM-dd"
                    onChange={handleDateChange}
                    minDate={today}
                />
            </div>

            {loading ? (
                <p>Завантаження...</p>
            ) : (
                <div className="schedule-table-wrap">
                    <table className="schedule-table">
                        <thead>
                            <tr>
                                <th>Час</th>
                                {doctors.map(doc => (
                                    <th key={doc.id}>{doc.name}</th>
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

                                        if (!working)
                                            return (
                                                <td key={key} className="cell-off">
                                                    —
                                                </td>
                                            );

                                        if (appt) {
                                            return (
                                                <td key={key} className="cell-booked">
                                                    Лікар зайнятий
                                                </td>
                                            );
                                        }

                                        return (
                                            <td key={key} className="cell-free">
                                                Доступний запис
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}