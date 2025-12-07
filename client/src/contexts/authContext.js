import React, { createContext, useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem("token");
        const role = localStorage.getItem("role");
        const email = localStorage.getItem("email");

        if (token && role) {
            setUser({ email, role });
        }
    }, []);

    const login = async (email, password) => {
        const res = await axiosClient.post("/guest/login", { email, password });

        const { token, user } = res.data;

        localStorage.setItem("token", token);
        localStorage.setItem("role", user.role);

        setUser(user);
    };
    
    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, setUser, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}