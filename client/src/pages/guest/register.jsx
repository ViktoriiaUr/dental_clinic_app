import React, { useState, useContext } from 'react';
import axiosClient from '../../api/axiosClient';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../contexts/authContext';
import { roleRedirect } from '../../utils/roleRedirect';
import "../../styles/components.css";
import "../../styles/page.css";

export default function Register() {
    const { setUser } = useContext(AuthContext);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("+380");
    const [password, setPassword] = useState("");
    
    const [errors, setErrors] = useState({});

    const navigate = useNavigate();
    
    const validate = () => {
        const newErrors = {};
    
        if (!name.trim()) newErrors.name = "Введіть ім'я";
        if (!email.trim()) newErrors.email = "Введіть email";
        if (!phone.trim()) newErrors.phone = "Введіть номер телефону";
         else if (!phone.startsWith("+380"))
            newErrors.phone = "Номер телефону повинен починатися з +380";
        else if (phone.length !== 13)
            newErrors.phone = "Номер телефону повинен містити 9 цифр після +380";
        if (!password) newErrors.password = "Введіть пароль";
        else if (password.length < 8) newErrors.password = "Пароль має містити мінімум 8 символів";
    
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handlePhoneChange = (e) => {
        let value = e.target.value;

        if (!value.startsWith("+380")) {
            value = "+380" + value.replace(/\D/g, "").slice(0, 9);
        } else {
            const rest = value.slice(4).replace(/\D/g, "").slice(0, 9);
            value = "+380" + rest;
        }

        setPhone(value);
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            const res = await axiosClient.post("/guest/register", { name, email, phone, password });
            const { token, user } = res.data;
    
            localStorage.setItem("token", token);
            localStorage.setItem("role", user.role);

            setUser(user);
            navigate(roleRedirect(user));
        } catch (err) {
            const status = err.response?.status;
            const msg = err.response?.data?.message || "Помилка реєстрації";
            const newErrors = { name: "", email: "", phone: "", password: "", general: "" };

            if (status === 409) {
                if (msg.includes("Email already registered")) { newErrors.email = "Цей email вже використовується" };
                if (msg.includes("Name already registered")) { newErrors.name = "Це ім'я вже зайнято" };
            }

            setErrors(newErrors);
        }
    };
    
    return (
        <div className="page-layout">
            <h2 className="page-title">Реєстрація</h2>

            {errors.general && <p className="error-text">{errors.general}</p>}

            <form className="card" onSubmit={submit}>
                <label className='label'>Ім'я</label>
                <input
                    className={`input ${errors.name ? "input-error" : ""}`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <p className="error-text">{errors.name}</p>}

                <label className='label'>Email</label>
                <input
                    className={`input ${errors.email ? "input-error" : ""}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && <p className="error-text">{errors.email}</p>}

                <label className='label'>Номер телефону</label>
                <input
                    className={`input ${errors.phone ? "input-error" : ""}`}
                    value={phone}
                    onChange={handlePhoneChange}
                />
                {errors.phone && <p className="error-text">{errors.phone}</p>}

                <label className='label'>Пароль</label>
                <input
                    type="password"
                    className={`input ${errors.password ? "input-error" : ""}`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {errors.password && <p className="error-text">{errors.password}</p>}

                <button className="btn" type="submit">
                    Зареєструватися
                </button>
            </form>
        </div>
    );
}