import axiosClient from "../api/axiosClient";

export async function login(email, password) {
    const res = await axiosClient.post("/guest/login", { email, password });
    const { token, user } = res.data;

    if (token) {
        localStorage.setItem("token", token);
        if (user && user.role) localStorage.setItem("role", user.role);
    }

    return { token, user };
}

export async function register(userData) {
    try {
    const res = await axiosClient.post('/guest/register', userData);
    return res.data;
  } catch (err) {
    console.error("REGISTER ERROR:", err.response?.data || err.message);
    throw err;
  }
}

export async function getProfile() {
    const res = await axiosClient.get("/guest/home");
    return res.data;
}

export function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
}