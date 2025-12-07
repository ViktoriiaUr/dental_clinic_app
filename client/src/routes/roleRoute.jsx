import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../contexts/authContext";

export default function RoleRoute({ children, role }) {
    const { user } = useContext(AuthContext);

    if (!user) {
        return <Navigate to="/login" replace />;
    }
    
    if (user.role !== role) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
};