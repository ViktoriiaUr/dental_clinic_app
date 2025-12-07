import axios from "axios";

const baseURL = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

const axiosClient = axios.create({
    baseURL,
    withCredentials: false,
    headers: { "Content-Type": "application/json" }
});

axiosClient.interceptors.request.use(config => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, error => Promise.reject(error));

axiosClient.interceptors.response.use(
    res => res,
    err => {
        if (err.response && err.response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("role");
        }
        return Promise.reject(err);
    }
);

export default axiosClient;