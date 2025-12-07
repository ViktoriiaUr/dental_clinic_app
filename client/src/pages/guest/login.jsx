import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { roleRedirect } from '../../utils/roleRedirect';
import axiosClient from '../../api/axiosClient';
import '../../styles/components.css';
import '../../styles/page.css';
import { AuthContext } from '../../contexts/authContext';

export default function Login() {
  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};

    if (!email.trim()) newErrors.email = "Введіть email";
    if (!password) newErrors.password = "Введіть пароль";
    else if (password.length < 8) newErrors.password = "Пароль має містити мінімум 8 символів";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const res = await axiosClient.post("/guest/login", { email, password });

      const { token, user } = res.data;
    
      localStorage.setItem("token", token);
      localStorage.setItem("role", user.role);

      setUser(user);
      navigate(roleRedirect(user));
    } catch (err) {
      const msg = err.response?.data?.message || "Помилка входу";

      const newErrors = { email: "", password: "", general: "" };

      if (msg.includes("Invalid credentials")) {
        newErrors.general = "Неправильний email або пароль";
      }

      setErrors(newErrors)
    }
  };

  return (
    <div className='page-layout'>
      <h2 className='page-title'>Вхід в систему</h2>
    
      <form onSubmit={submit} className='card'>
        {errors.general && <p className="error-text">{errors.general}</p>}

        <label className='label'>Email</label>
        <input
          className={`input ${errors.email ? "input-error" : ""}`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errors.email && <p className="error-text">{errors.email}</p>}
        
        <label className='label'>Пароль</label>
        <input
          type="password"
          className={`input ${errors.password ? "input-error" : ""}`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {errors.password && <p className="error-text">{errors.password}</p>}
        
        <button className='btn' type="submit">
          Увійти
        </button>
      </form>
    </div>
  );
}
