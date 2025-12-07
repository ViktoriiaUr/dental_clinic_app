const pool = require("../../config/db");

class PatientRepository {
    constructor(db = pool) {
        this.db = db;
    }

    async getSchedule(patient_id, date) {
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

        const appointments = appointmentsRes.rows.map(a => ({
            ...a,
            is_current_user: a.patient_id === patient_id
        }));

        return { doctors, work_hours, appointments };
    }

    async createAppointment({ patient_id, doctor_id, start_time }) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");

            const conflictRes = await client.query(`
                SELECT id FROM appointments
                WHERE doctor_id = $1 AND start_time = $2
            `, [doctor_id, start_time]);

            if (conflictRes.rows.length > 0) {
                throw new Error("Цей слот вже зайнятий");
            }

            const insertRes = await client.query(`
                INSERT INTO appointments (patient_id, doctor_id, start_time, end_time)
                VALUES ($1, $2, $3, ($3::timestamp + interval '30 minutes'))
                RETURNING *
            `, [patient_id, doctor_id, start_time]);

            await client.query("COMMIT");
            return insertRes.rows[0];
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    }

    async cancelAppointment(appointment_id) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");

            const res = await client.query(`
                DELETE FROM appointments
                WHERE id = $1
            `, [appointment_id]);

            await client.query("COMMIT");
            return true;
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    }

    async getAppointmentHistory(patientId) {
        const sql = `
            SELECT
                a.id AS appointment_id,
                a.start_time,
                d.id AS doctor_id,
                u.name AS doctor_name,
                mr.id AS record_id,
                mr.procedure_id,
                bp.name AS procedure_name,
                mr.total_price,
                mr.is_paid
            FROM appointments a
            LEFT JOIN doctors d ON a.doctor_id = d.id
            LEFT JOIN users u ON d.user_id = u.id
            LEFT JOIN medical_records mr ON mr.id = a.id 
            LEFT JOIN base_procedures bp ON mr.procedure_id = bp.id
            WHERE a.patient_id = $1
            ORDER BY a.start_time DESC
        `;
        const res = await this.db.query(sql, [patientId]);
        return res.rows.map(r => ({
            id: r.appointment_id,
            start_time: r.start_time,
            doctor_id: r.doctor_id,
            doctor_name: r.doctor_name,
            record_id: r.record_id,
            procedure_id: r.procedure_id,
            procedure_name: r.procedure_name || "-",
            total_price: r.total_price || 0,
            is_paid: r.is_paid || false
        }));
    }

    async getAppointmentFullInfo(recordId) {
        const sql = `
        SELECT
            mr.id AS record_id,
            mr.tooth_number,
            mr.note,
            mr.total_price,
            mr.created_at,

            u_patient.name AS patient_name,
            u_patient.phone AS patient_phone,

            u_doctor.name AS doctor_name,
            d.specialization AS doctor_specialization,

            bp.name AS procedure_name,
            bp.base_price AS procedure_price,

            ads.id AS service_id,
            ads.name AS service_name,
            ads.price AS service_price,

            a.start_time AS start_time

        FROM medical_records mr
        LEFT JOIN users u_patient ON u_patient.id = mr.patient_id
        LEFT JOIN doctors d ON d.id = mr.doctor_id
        LEFT JOIN users u_doctor ON u_doctor.id = d.user_id
        LEFT JOIN base_procedures bp ON bp.id = mr.procedure_id

        LEFT JOIN medical_record_services mrs ON mrs.record_id = mr.id
        LEFT JOIN additional_services ads ON ads.id = mrs.service_id
        LEFT JOIN appointments a ON a.id = mr.id

        WHERE mr.id = $1
    `;

        const res = await this.db.query(sql, [recordId]);
        if (res.rows.length === 0) return null;

        const first = res.rows[0];

        const result = {
            record_id: first.record_id,
            created_at: first.created_at,
            tooth_number: first.tooth_number,
            note: first.note,
            total_price: first.total_price,

            patient_name: first.patient_name,
            patient_phone: first.patient_phone,

            doctor_name: first.doctor_name,
            doctor_specialization: first.doctor_specialization,

            procedure_name: first.procedure_name,
            procedure_price: first.procedure_price,

            start_time: first.start_time,

            services: []
        };

        res.rows.forEach(row => {
            if (row.service_id) {
                result.services.push({
                    id: row.service_id,
                    name: row.service_name,
                    price: row.service_price
                });
            }
        });

        return result;
    }

    async updateProfile(userId, { name, phone }) {
        const res = await this.db.query(
            `UPDATE users SET name = $1, phone = $2 WHERE id = $3 RETURNING id, email, role, phone`,
            [name, phone, userId]
        );
        return res.rows[0];
    }
}

module.exports = PatientRepository;