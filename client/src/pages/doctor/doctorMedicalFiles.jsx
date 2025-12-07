import React, { useState, useEffect } from "react";
import axiosClient from "../../api/axiosClient";
import "../../styles/recordDetails.css";

export default function MedicalFiles({ doctorId, recordId }) {
  const [files, setFiles] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [zoomedImage, setZoomedImage] = useState(null);

  async function loadFiles() {
    try {
      const res = await axiosClient.get(`/doctors/${doctorId}/records/${recordId}/files`);
      setFiles(res.data || []);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    if (isModalOpen) loadFiles();
  }, [isModalOpen]);

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError("");

    const fd = new FormData();
    fd.append("file", file);

    try {
      await axiosClient.post(`/doctors/${doctorId}/records/${recordId}/files`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      await loadFiles();
    } catch (err) {
      console.error(err);
      setError("Error loading files");
    } finally {
      setUploading(false);
    }
  }

  async function deleteFile(fileId) {
    if (!window.confirm("Видалити файл?")) return;

    try {
      await axiosClient.delete(`/doctors/${doctorId}/records/${recordId}/files/${fileId}`);
      setFiles(files.filter((f) => f.id !== fileId));
    } catch (err) {
      console.error(err);
    }
  }

  function renderFilePreview(file) {
    const fileName = file.filename;
    const ext = fileName.split(".").pop().toLowerCase();
 
    const url = file.url;

    if (["jpg", "jpeg", "png"].includes(ext)) {
      return (
        <img
          src={url}
          alt="preview"
          className="file-preview-img"
          onClick={() => setZoomedImage(url)}
          style={{ cursor: "pointer" }}
        />
      );
    }

    return (
      <button className="btn-small" onClick={() => window.open(url, "_blank")}>
        Завантажити
      </button>
    );
  }

  return (
    <>
      <button className="btn" onClick={() => setIsModalOpen(true)}>
        Прикріплені файли
      </button>

      <label className="btn-add">
        + додати вкладення
        <input type="file" hidden onChange={handleUpload} />
      </label>

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-window" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Прикріплені файли</h3>

              <label className="btn-add">
                + додати вкладення
                <input type="file" hidden onChange={handleUpload} />
              </label>
            </div>

            {uploading && <p>Завантаження...</p>}
            {error && <p className="error-text">{error}</p>}

            {files.length === 0 ? (
              <p style={{ marginTop: "10px" }}>Файлів немає</p>
            ) : (
              <div className="file-list">
                {files.map((f) => (
                  <div key={f.id} className="file-item">
                    <div className="file-preview">{renderFilePreview(f)}</div>

                    <p className="file-name">{f.filename}</p>

                    <button
                      className="btn-cancel"
                      onClick={() => deleteFile(f.id)}
                    >
                      Видалити
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setIsModalOpen(false)}
              >
                Закрити
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomedImage && (
        <div className="modal-overlay" onClick={() => setZoomedImage(null)}>
          <img src={zoomedImage} alt="zoom" className="zoomed-img" />
        </div>
      )}
    </>
  );
}
