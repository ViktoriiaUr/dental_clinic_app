import axiosClient from "../api/axiosClient";

export async function getDoctorSchedule() {
    const res = await axiosClient.get("/doctors/schedule");
    return res.data;
}

export async function getDoctorRecords() {
    const res = await axiosClient.get("/doctors/records");
    return res.data;
}

export async function generateWorkAct(recordId) {
    const res = await axiosClient.get(`/doctors/appointments/${recordId}/pdf`, { responseType: 'blob' });
    return res.data;
}