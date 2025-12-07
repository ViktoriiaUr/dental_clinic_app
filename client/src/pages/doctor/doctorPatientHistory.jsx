import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import "../../styles/patients.css";

export default function DoctorSPatientHistory() {
  const { id, pid } = useParams();
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(null);

  async function loadPatients() {
    try {
      const res = await axiosClient.get(`/doctors/${id}/patients-list`);
      setPatients(res.data);
    } catch (e) {
      console.error(e);
    }
  }

  async function loadHistory(patientId) {
    try {
      const res = await axiosClient.get(`/doctors/${id}/records/patients/${patientId}`);
      setRecords(res.data);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadPatients();
    if (pid) loadHistory(pid);
  }, [pid]);

  const filteredPatients = patients
    .filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase())
    );

  function isPast(dateString) {
    return new Date(dateString) < new Date();
  }

  async function cancelAppointment(apptId) {
    try {
      await axiosClient.delete(`/doctors/${id}/appointments/${apptId}`);
      loadHistory(pid);
      setModalOpen(null);
    } catch (err) {
      console.error(err);
      alert("Не вдалося скасувати прийом");
    }
  }

  async function downloadWorkAct(recordId) {
    try {
      const res = await axiosClient.get(
        `/doctors/${id}/records/${recordId}/act`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `work_act_${recordId}.pdf`);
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
      <div className="admin-schedule-header">
        <h2>Історія прийомів</h2>
      </div>

      {pid ? (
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
            {records.map((r) => {
              const past = isPast(r.start_time);
              return (
                <tr key={r.id}>
                  <td>{new Date(r.start_time).toLocaleString()}</td>
                  <td>{r.doctor_name}</td>
                  <td>{r.procedure_name || "-"}</td>
                  <td>{r.total_price || 0} грн</td>

                  <td>
                    {past ? ((
                      r.record_id ? (
                        <button className="btn-details"
                          onClick={() => navigate(`/doctors/${id}/records/${r.record_id || r.id}`)}
                        >Деталі
                        </button>
                      ) : (
                        <button className="btn-add"
                          onClick={() => navigate(`/doctors/${id}/records/${r.record_id || r.id}`)}
                        >Додати запис
                        </button>
                      )
                    )) : (
                      <button
                        className="btn-cancel"
                        onClick={() =>
                          setModalOpen({ type: "confirmDelete", appt: r })
                        }
                      >
                        Скасувати
                      </button>
                    )}
                  </td>

                  <td>
                    {r.record_id ? (
                      <button
                        className="btn-act"
                        onClick={() => downloadWorkAct(r.record_id)}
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
      ) : (
        <div className="patients-list">
          <h3>Виберіть пацієнта</h3>

          <input
            type="text"
            className="search-input"
            placeholder="Пошук пацієнта"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <ul className="patients-ul">
            {filteredPatients.length > 0 ? (
              filteredPatients.map((p) => (
                <li
                  key={p.id}
                  className="patient-item"
                  onClick={() => navigate(`/doctors/${id}/records/patients/${p.id}`)}
                >
                  {p.name}
                </li>
              ))
            ) : (
              <li className="no-results">Нічого не знайдено</li>
            )}
          </ul>
        </div>
      )}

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