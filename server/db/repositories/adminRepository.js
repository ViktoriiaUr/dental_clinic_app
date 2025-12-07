const pool = require("../../config/db");


class AdminRepository {
    constructor(db = pool) {
        this.db = db;
    }

    async getAllDoctorsSchedule(date) {
        const doctors = await this.db.query(`
        SELECT d.id, u.name 
        FROM doctors d
        JOIN users u ON u.id = d.user_id
        ORDER BY d.id
        `);

        const workHours = await this.db.query(`
        SELECT doctor_id, 
            TO_CHAR(start_time, 'HH24:MI') AS start_time,
            TO_CHAR(end_time, 'HH24:MI') AS end_time
        FROM work_hours
        WHERE date = $1
        `, [date]);

        const appointments = await this.db.query(
          `  SELECT 
                a.id,
                a.doctor_id,
                TO_CHAR(a.start_time AT TIME ZONE 'Europe/Kiev', 'HH24:MI') AS start_time,
                TO_CHAR(a.end_time AT TIME ZONE 'Europe/Kiev', 'HH24:MI') AS end_time,
                u.name AS patient_name
            FROM appointments a
            JOIN users u ON u.id = a.patient_id
            WHERE DATE(a.start_time AT TIME ZONE 'Europe/Kiev') = $1
            ORDER BY a.start_time`,
            [date]);

        return {
            doctors: doctors.rows,
            work_hours: workHours.rows,
            appointments: appointments.rows
        };
    }

    async getDoctorSchedule(doctorId, date) {

        const workHours = await this.db.query(`
            SELECT TO_CHAR(start_time, 'HH24:MI') AS start_time,
            TO_CHAR(end_time, 'HH24:MI') AS end_time
            FROM work_hours
            WHERE doctor_id = $1 AND date = $2
            `, [doctorId, date]);

        const appointments = await this.db.query(`
            SELECT a.id,
                TO_CHAR(a.start_time AT TIME ZONE 'Europe/Kiev', 'HH24:MI') AS start_time,
                TO_CHAR(a.end_time AT TIME ZONE 'Europe/Kiev', 'HH24:MI') AS end_time,
                u.name AS patient_name,
                u.id AS patient_id
            FROM appointments a
            JOIN users u ON u.id = a.patient_id
            WHERE a.doctor_id = $1 AND DATE(a.start_time AT TIME ZONE 'Europe/Kiev') = $2
            ORDER BY a.start_time
            `, [doctorId, date]);

        return {
            work_hours: workHours.rows[0] || null,
            appointments: appointments.rows
        };
    }

    async manageDoctorSchedule(doctorId, date, scheduleData) {
        const client = await this.db.connect();
        try {
            await client.query('BEGIN');

            for (const item of scheduleData) {
                if (!item.time || (item.action !== 'create' && item.action !== 'delete')) {
                    throw new Error('Invalid schedule item');
                }

                const startTimestamp = `${date} ${item.time}:00`; 

                if (item.action === 'create') {
                    if (!item.patient_id) throw new Error('patient_id required for create');

                    const conflictQ = await client.query(
                        `SELECT id FROM appointments 
                        WHERE doctor_id = $1 AND start_time = $2::timestamp`,
                        [doctorId, startTimestamp]
                    );

                    if (conflictQ.rowCount > 0) {
                        const e = new Error('Time slot already taken');
                        e.code = 'SLOT_CONFLICT';
                        throw e;
                    }

                    await client.query(
                        `INSERT INTO appointments (patient_id, doctor_id, start_time, end_time)
                        VALUES ($1, $2, $3::timestamp, ($3::timestamp + interval '30 minutes'))`,
                        [item.patient_id, doctorId, startTimestamp]
                    );
                }

                if (item.action === 'delete') {
                    await client.query(
                        `DELETE FROM appointments
                        WHERE doctor_id = $1 AND start_time = $2::timestamp`,
                        [doctorId, startTimestamp]
                    );
                }
            }

            await client.query('COMMIT');
            return true;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async updateDoctorWorkHours(doctorId, date, start_time, end_time) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");

            await client.query(`
            INSERT INTO work_hours (doctor_id, date, start_time, end_time)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (doctor_id, date)
            DO UPDATE SET start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time
        `, [doctorId, date, start_time, end_time]);

            await client.query("COMMIT");
            return true;

        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    }

    async getPatientsList() {
        const result = await this.db.query(`
            SELECT id, name 
            FROM users 
            WHERE role = 'patient'
            ORDER BY name
            `);
        return result.rows;
    }

    async generateFinancialReport({ dateFrom, dateTo }) {
        const sql = `
            SELECT COUNT(*) AS appointments_count,
                SUM(mr.total_price) AS total_revenue
            FROM appointments a
            LEFT JOIN medical_records mr ON mr.id = a.id
            WHERE a.start_time BETWEEN $1 AND $2
        `;
        const res = await this.db.query(sql, [dateFrom, dateTo]);
        return res.rows[0] || { appointments_count: 0, total_revenue: 0 };
    }

    async getUsers() {
        const res = await this.db.query(`
            SELECT id, email, role, name, phone 
            FROM users
            ORDER BY id
            `);
        return res.rows;
    }

    async updateUser(userId, { name, phone, role }) {
        const res = await this.db.query(`
            UPDATE users 
            SET name = $1, phone = $2, role = $3
            WHERE id = $4
            RETURNING id, email, role, name, phone`,
            [name, phone, role, userId]
        );
        return res.rows[0];
    }

    async deleteUser(userId) {
        const res = await this.db.query(`
            DELETE FROM users
            WHERE id = $1
            RETURNING id`,
            [userId]
        );
        return res.rows[0];        
    }
}

function add30(time) {
    let [h, m] = time.split(":").map(Number);
    m += 30;
    if (m >= 60) { h++; m -= 60; }
    return `${h}:${m === 0 ? "00" : m}`;
}

module.exports = AdminRepository;