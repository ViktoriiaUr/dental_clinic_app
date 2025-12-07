const pool = require("../../config/db");

class GuestRepository {
    constructor(db = pool) {
        this.db = db;
    }

    async getHomeInfo() {
        return { title: 'Dental Clinic', description: 'Web app for dental clinic' };
    }

    async createPatient({ email, password_hash, name, phone }) {
        const sql = `
            INSERT INTO users (email, password_hash, role, name, phone)
            VALUES ($1, $2, 'patient', $3, $4)
            RETURNING id, email, role, name, phone
        `;
        const values = [email, password_hash, name, phone];
        const res = await this.db.query(sql, values);
        return res.rows[0];
    }

    async findUserByEmail(email) {
        const res = await this.db.query(`SELECT * FROM users WHERE email=$1`, [email]);
        return res.rows[0] || null;
    }

    async findUserByName(name) {
        const res = await this.db.query(`SELECT * FROM users WHERE name=$1`, [name]);
        return res.rows[0] || null;
    }

    async getSchedule(date) {
        const doctorsRes = await this.db.query(`
            SELECT d.id, u.name, d.specialization
            FROM doctors d
            JOIN users u ON d.user_id = u.id
            ORDER BY d.id ASC
        `);
        const doctors = doctorsRes.rows;

        const workHoursRes = await this.db.query(`
            SELECT doctor_id, 
                date, 
                TO_CHAR(start_time, 'HH24:MI') AS start_time,
                TO_CHAR(end_time, 'HH24:MI') AS end_time
            FROM work_hours
            WHERE date = $1
        `, [date]);
        const work_hours = workHoursRes.rows;

        const appointmentsRes = await this.db.query(`
            SELECT a.id, 
                TO_CHAR(a.start_time AT TIME ZONE 'Europe/Kiev', 'HH24:MI') AS start_time,
                TO_CHAR(a.end_time AT TIME ZONE 'Europe/Kiev', 'HH24:MI') AS end_time, 
                d.id AS doctor_id, u.name AS doctor_name, a.patient_id
            FROM appointments a
            JOIN doctors d ON a.doctor_id = d.id
            JOIN users u ON d.user_id = u.id
            WHERE (a.start_time AT TIME ZONE 'Europe/Kiev')::date = $1::date
            ORDER BY a.start_time ASC
        `, [date]);

        const appointments = appointmentsRes.rows;

        return { doctors, work_hours, appointments };
    }
}

module.exports = GuestRepository;