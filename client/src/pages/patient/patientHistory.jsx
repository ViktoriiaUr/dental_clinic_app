import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import "../../styles/patients.css";

export default function PatientAppointmentHistory() {
  const { id } = useParams();
  const [appointments, setAppointments] = useState([]);
  const [modalOpen, setModalOpen] = useState(null);

  async function loadHistory() {
    try {
      const res = await axiosClient.get(`/patients/${id}/appointments`);
      setAppointments(res.data);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadHistory();
  }, [id]);

  function isPast(dateString) {
    return new Date(dateString) < new Date();
  }

  async function cancelAppointment(apptId) {
    try {
      await axiosClient.delete(`/patients/${id}/appointments/${apptId}`);
      loadHistory();
      setModalOpen(null);
    } catch (err) {
      console.error(err);
      alert("Не вдалося скасувати прийом");
    }
  }

  async function downloadWorkAct(appt) {
    if (!appt.record_id) return;
    try {
      const res = await axiosClient.get(`/patients/${id}/appointments/${appt.id}/act`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `work_act_${appt.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error(err);
      alert("Не вдалося завантажити акт");
    }
  }

  return (
    <div className="record-details-page">
      <h2>Історія моїх прийомів</h2>

      <table className="history-table">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Лікар</th>
            <th>Процедура</th>
            <th>Вартість</th>
            <th>Деталі</th>
            <th>Акт</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appt) => {
            const past = isPast(appt.start_time);
            return (
              <tr key={appt.id}>
                <td>{new Date(appt.start_time).toLocaleString()}</td>
                <td>{appt.doctor_name}</td>
                <td>{appt.procedure_name || "-"}</td>
                <td>{appt.total_price || 0} грн</td>

                <td>
                  {!past && (
                    <button
                      className="btn-cancel"
                      onClick={() =>
                        setModalOpen({ type: "confirmDelete", appt })
                      }
                    >
                      Скасувати
                    </button>
                  )}
                </td>

                <td>
                  {appt.record_id ? (
                    <button
                      className="btn-act"
                      onClick={() => downloadWorkAct(appt)}
                    >
                      PDF
                    </button>
                  ) : (
                    <span className="disabled">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {modalOpen && modalOpen.type === "confirmDelete" && (
        <div className="modal-overlay">
          <div className="modal">
            <p>Скасувати прийом?</p>
            <div className="modal-actions">
              <button
                className="btn-add"
                onClick={() => cancelAppointment(modalOpen.appt.id)}
              >
                Так
              </button>
              <button className="btn-cancel" onClick={() => setModalOpen(null)}>
                Ні
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
