import axiosClient from "../api/axiosClient";

export async function uploadFileForRecord(recordId, formData) {
    const res = await axiosClient.post(`/doctor/patients/${recordId}/files`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data;
}

export async function downloadFile(fileId) {
    const res = await axiosClient.get(`/files/${fileId}`, { responseType: 'blob' });
    return res.data;
}