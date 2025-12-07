import React, { useEffect, useState } from "react";
import axiosClient from "../../api/axiosClient";
import "../../styles/recordDetails.css";

export default function DoctorTemplates() {
  const doctorId = localStorage.getItem("doctorId");
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadTemplates() {
    try {
      const res = await axiosClient.get(`/doctors/${doctorId}/templates`);
      setTemplates(res.data || []);
    } catch (err) {
      console.error(err);
      setError("Error loading templates");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTemplates();
  }, []);

  async function downloadTemplate(name) {
    try {
      const response = await axiosClient.get(
        `/doctors/${doctorId}/templates/${name}`,
        { responseType: "blob" } // <-- важливо!
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert("Не вдалося завантажити файл");
    }
  }

  return (
    <div className="record-details-page">
      <h2>Шаблони документів</h2>

      {loading && <p>Завантаження...</p>}
      {error && <p className="error-text">{error}</p>}

      {templates.length === 0 ? (
        <p>Шаблони відсутні</p>
      ) : (
        <ul className="template-list">
          {templates.map((t) => (
            <li
              key={t.filename}
              className="template-item"
              onClick={() => downloadTemplate(t.filename)}
              style={{ cursor: "pointer", marginBottom: "8px" }}
            >
              {t.filename}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
