import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../contexts/authContext';
import '../../styles/page.css';
import '../../styles/components.css';
import toothFairy from '../../assets/toothFairy.png';

function formatLocalDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${da}`;
}

export default function Home() {
    const { user } = useContext(AuthContext);
    const isLoggedIn = !!user;
    const role = localStorage.getItem("role");

    return (
        <div className="home-page">
            <section className="fairy">
                <div className="fairy-text">
                    <h1>Стоматологічний кабінет </h1>
                    <h1>"Зубна фея"</h1>
                    <p>Ласкаво просимо! Дбайте про свою усмішку разом з нами.</p>
                    <div className="fairy-buttons">
                        {!isLoggedIn && (
                            <>
                                <Link to={`schedule`} className="btn">Розклад прийому</Link>
                                <Link to="/register" className="btn">Зареєструватися</Link>
                                <Link to="/login" className="btn">Увійти</Link>
                            </>
                        )}
                        {role === "admin" && (
                            <Link to={`/admin/schedule/${formatLocalDate(new Date())}`} className="btn">Розклад прийому</Link>
                        )}
                        {role === "doctor" && (
                            <Link to={`/doctors/${user.id}/schedule/${formatLocalDate(new Date())}`} className="btn">Розклад прийому</Link>
                        )}
                        {role === "patient" && (
                            <Link to={`/patients/${user.id}/schedule/${formatLocalDate(new Date())}`} className="btn">Розклад прийому</Link>
                        )}
                        </div>
                </div>
                <div className="fairy-image">
                    <img src={toothFairy} alt="Dentist" />
                </div>
            </section>

            <section className="features">
                <div className="feature">
                    <h2>Сучасне обладнання</h2>
                    <p>Ми використовуємо новітні технології для комфортного лікування.</p>
                </div>
                <div className="feature">
                    <h2>Професійні лікарі</h2>
                    <p>Наші стоматологи мають багаторічний досвід та високу кваліфікацію.</p>
                </div>
                <div className="feature">
                    <h2>Зручний запис</h2>
                    <p>Записуйтеся на прийом онлайн через наш веб-застосунок.</p>
                </div>
            </section>
            
            <section className="contact">
                <h2>Зв'язатися з нами</h2>
                <p>Телефон: +380 66 405 1223</p>
                <p>Email: info@zubna-feya.com</p>
            </section>
        </div>
    );
}