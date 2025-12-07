import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/authContext';
import '../styles/components.css';

function formatLocalDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${da}`;
}

export default function Header() {
  const { user, setUser } = useContext(AuthContext);
  const [openPanel, setOpenPanel] = useState(false);
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setUser(null);
    navigate("/");
  }

  const isLoggedIn = !!user;

  const getPanelLinks = () => {
    if (!user || user.role === "admin") return [];
  
    if (user.role === "admin") {
      return [
        { path: "/admin/schedule", label: "Розклад лікарів" },
      ];
    }

    if (user.role === "doctor") {
      return [
        { path: `/doctors/${user.id}/schedule`, label: "Персональний розклад" },
        { path: `/doctors/${user.id}/patients-list`, label: "Пацієнти" },
        { path: `/doctors/${user.id}/templates`, label: "Бланки документів" },
      ];
    }

    if (user.role === "patient") {
      return [
        { path: `/patients/${user.id}/schedule`, label: "Розклад прийому" },
        { path: `/patients/${user.id}/records`, label: "Мої прийоми" },
      ];
    }

    return [];
  }

  return (
    <header className="header">
      <Link to="/guest" className='header-logo'>
        <img src={require('../assets/toothFairy.png')} alt='Логотип' />
        Зубна фея
      </Link>
      <nav className="header-nav">
        {!isLoggedIn && (
          <>
            <Link to={`/guest/schedule/${formatLocalDate(new Date())}`}>Розклад прийому</Link>
            <Link to="/login">Увійти</Link>
            <Link to="/register">Реєстрація</Link>
          </>
        )}

        {isLoggedIn && (
          <>
            <Link
              to={
                user.role === "admin"
                  ? "/admin/schedule"
                  : user.role === "doctor"
                    ? `/doctors/${user.id}/schedule`
                    : `/patients/${user.id}/schedule`
              }>
              Розклад прийому
            </Link>
            <div
              className="panel-dropdown-wrapper">
              <span className="panel-btn" onClick={() => setOpenPanel(prev => !prev)}>
                Функціонал
              </span>
              {openPanel && (
                <div className="panel-dropdown"
                  onMouseLeave={() => setOpenPanel(false)}
                >
                  {getPanelLinks().map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="panel-item"
                      onClick={() => setOpenPanel(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link to="/profile">
              <div className="user-display">
                <span className="user-name">{user.name}</span>
                {user.role === "doctor" && (
                  <span className="user-role">Лікар</span>
                )}
              </div>
            </Link>
            
            <button className="header-btn" onClick={handleLogout}>
              Вийти
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
