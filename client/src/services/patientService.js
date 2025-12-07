import axiosClient from "../api/axiosClient";

export async function getPatientHistory() {
    const res = await axiosClient.get("/patients/history");
    return res.data;
}

export async function getSchedule() {
  const res = await axiosClient.get("/patients/schedule");
  return res.data;
}

export async function createAppointmentForPatient(userData) {
    const res = await axiosClient.post("/patients/appointments", userData);
    return res.data;
}

export async function cancelAppointment(appointmentId) {
  const res = await axiosClient.delete(`/patients/appointments/${appointmentId}`);
  return res.data;
}

export async function downloadWorkAct(recordId) {
  const res = await axiosClient.get(`/patients/appointments/${recordId}/work-act`, { responseType: 'blob' });
  return res.data;
}

export async function downloadRecordPdf(recordId) {
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/patients/appointments/${recordId}/work-act`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
        alert("Файл не знайдено");
        return;
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `work_act_${recordId}.pdf`; a.click();
}