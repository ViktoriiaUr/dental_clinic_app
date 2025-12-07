const pool = require("../../config/db");
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "../../uploads/templates");

class DoctorRepository {
    constructor(db = pool) {
        this.db = db;
    }

    async getDoctorSchedule(user_id, date) {
        const d = await this.db.query(
            `SELECT id FROM doctors WHERE user_id = $1`,
            [user_id]
        );
        if (d.rows.length === 0) return { work_hours: null, appointments: [] };

        const doctor_id = d.rows[0].id;

        const workHours = await this.db.query(`
            SELECT TO_CHAR(start_time, 'HH24:MI') AS start_time,
            TO_CHAR(end_time, 'HH24:MI') AS end_time
            FROM work_hours
            WHERE doctor_id = $1 AND date = $2
            `, [doctor_id, date]);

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
            `, [doctor_id, date]);

        return {
            work_hours: workHours.rows[0] || null,
            appointments: appointments.rows
        };
    }

    async getPatientRecords(patientId) {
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

    async createAppointmentForPatient({ doctor_user_id, patient_id, start_time }) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");
            const doctorRes = await client.query(
                `SELECT id FROM doctors WHERE user_id = $1`,
                [doctor_user_id]
            );

            if (doctorRes.rows.length === 0) {
                throw new Error("Doctor not found");
            }

            const doctor_id = doctorRes.rows[0].id;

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

    async cancelAppointment(apptId) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");

            await client.query(
                `DELETE FROM appointments WHERE id = $1`,
                [apptId]
            );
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

    async getRecordById(recordId) {
        const res = await this.db.query(
            `SELECT
                mr.*,
                u_p.name AS patient_name,
                u_d.name AS doctor_name,
                a.start_time,
                bp.base_price AS procedure_price
            FROM medical_records mr
            LEFT JOIN users u_p ON u_p.id = mr.patient_id
            LEFT JOIN doctors d ON d.id = mr.doctor_id
            LEFT JOIN users u_d ON u_d.id = d.user_id
            LEFT JOIN base_procedures bp ON bp.id = mr.procedure_id
            LEFT JOIN appointments a ON a.id = mr.id
            WHERE mr.id = $1`,
            [recordId]
        );
        
        if (!res.rows.length) return null;
        const record = res.rows[0];

        const services = await this.getRecordServices(recordId);

        const procedure_price = parseFloat(record.procedure_price || 0);
        const servicesSum = services.reduce((sum, s) => sum + parseFloat(s.price || 0), 0);
        const total_price = procedure_price + servicesSum;

        return {
            ...record,
            procedure_price,
            services,
            total_price
        };
    }

    async getRecordServices(recordId) {
        const res = await this.db.query(
            `SELECT s.id as service_id, s.name, s.price 
             FROM medical_record_services mrs
             JOIN additional_services s ON mrs.service_id = s.id
             WHERE mrs.record_id = $1`,
            [recordId]
        );
        return res.rows;
    }

    async getAppointmentByRecordId(recordId) {
        const res = await this.db.query(
            `SELECT * FROM appointments WHERE id = $1`,
            [recordId]
        );
        return res.rows[0] || null;
    }

    async getUserById(userId) {
        const res = await this.db.query(
            `SELECT id, name, email FROM users WHERE id = $1`,
            [userId]
        );
        return res.rows[0] || null;
    }

    async getAppointmentById(appointmentId) {
        const res = await this.db.query(
            `SELECT 
                a.id,
                u_p.name AS patient_name,
                u_d.name AS doctor_name,
                a.start_time
            FROM appointments a
            LEFT JOIN users u_p ON u_p.id = a.patient_id
            LEFT JOIN doctors d ON d.id = a.doctor_id
            LEFT JOIN users u_d ON u_d.id = d.user_id
            WHERE a.id = $1`,
            [appointmentId]
        );
        return res.rows[0] || null;
    }

    async createRecord(data) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");

            const doctorRes = await client.query(
                `SELECT id FROM doctors WHERE user_id = $1`,
                [data.doctor_user_id]
            );
            if (!doctorRes.rows.length) throw new Error("Doctor not found");
            const doctor_id = doctorRes.rows[0].id;

            const procRes = await client.query(
                `SELECT base_price FROM base_procedures WHERE id = $1`,
                [data.procedure_id]
            );
            const procedure_price = parseFloat(procRes.rows[0].base_price || 0);

            let servicesSum = 0;
            if (data.services?.length > 0) {
                const svcIds = data.services.map(s => s.service_id);
                const svcRes = await client.query(
                    `SELECT SUM(price) AS total FROM additional_services WHERE id = ANY($1::int[])`,
                    [svcIds]
                );
                servicesSum = parseFloat(svcRes.rows[0].total || 0);
            }

            const total_price = procedure_price + servicesSum;

            const recRes = await client.query(
                `INSERT INTO medical_records
                (id, patient_id, doctor_id, tooth_number, procedure_id, note, total_price, is_paid)
                VALUES ($1, (SELECT patient_id FROM appointments WHERE id=$1), $2, $3, $4, $5, $6, $7)
                RETURNING id`,
                [data.recordId, doctor_id, data.tooth_number, data.procedure_id, data.note, total_price, data.is_paid]
            );
            const newId = recRes.rows[0].id;

            for (const s of data.services) {
                await client.query(
                    `INSERT INTO medical_record_services (record_id, service_id)
         VALUES ($1, $2)`,
                    [newId, s.service_id]
                );
            }

            await client.query("COMMIT");
            return { id: newId };

        } catch (err) {
            await client.query("ROLLBACK");
            throw err;

        } finally {
            client.release();
        }
    }

    async updateRecord(data) {
        const client = await this.db.connect();
        try {
            await client.query("BEGIN");

            const doctorRes = await client.query(
                `SELECT id FROM doctors WHERE user_id = $1`,
                [data.doctor_user_id]
            );
            if (!doctorRes.rows.length) throw new Error("Doctor not found");

            const doctor_id = doctorRes.rows[0].id;

            const procRes = await client.query(
                `SELECT base_price FROM base_procedures WHERE id = $1`,
                [data.procedure_id]
            );
        const procedure_price = parseFloat(procRes.rows[0].base_price || 0);

        let servicesSum = 0;
            if (data.services?.length > 0) {
                const svcIds = data.services.map(s => s.service_id);
                const svcRes = await client.query(
                    `SELECT SUM(price) AS total FROM additional_services WHERE id = ANY($1::int[])`,
                    [svcIds]
                );
                servicesSum = parseFloat(svcRes.rows[0].total || 0);
            }

            const total_price = procedure_price + servicesSum;

            await client.query(
                `UPDATE medical_records
                SET tooth_number = $1,
                    procedure_id = $2,
                    note = $3,
                    total_price = $4,
                    is_paid = $5
                WHERE id = $6 AND doctor_id = $7`,
                [data.tooth_number, data.procedure_id, data.note, total_price, data.is_paid, data.recordId, doctor_id]
            );

            await client.query(
                `DELETE FROM medical_record_services WHERE record_id = $1`,
                [data.recordId]
            );

            for (const s of data.services) {
                await client.query(
                    `INSERT INTO medical_record_services (record_id, service_id)
                    VALUES ($1, $2)`,
                    [data.recordId, s.service_id]
                );
            }

            await client.query("COMMIT");
            return { updated: true };

        } catch (err) {
            await client.query("ROLLBACK");
            throw err;

        } finally {
            client.release();
        }
    }

    async getBaseProcedures() {
        const res = await this.db.query(`
            SELECT id, name, base_price 
            FROM base_procedures 
            ORDER BY name
        `);
        return res.rows;
    }

    async getAdditionalServices() {
        const res = await this.db.query(`
            SELECT id, name, price 
            FROM additional_services
            ORDER BY name
        `);
        return res.rows;
    }

    async getMedicalFiles(recordId) {
        const patientRes = await this.db.query(
            `SELECT patient_id FROM appointments WHERE id = $1`,
            [recordId]
        );

        if (!patientRes.rows.length) throw new Error("Patient not found");

        const patientId = patientRes.rows[0].patient_id;

        const res = await this.db.query(
            `SELECT id, file_name, file_path, mime_type, uploaded_at
            FROM medical_files
            WHERE patient_id = $1
            ORDER BY uploaded_at DESC`,
            [patientId]
        );

        return res.rows.map(f => ({
            id: f.id,
            filename: f.file_name,
            url: `${process.env.SERVER_BASE_URL}/uploads/files/${f.file_path.split("/").pop()}`,
            mime_type: f.mime_type,
            uploaded_at: f.uploaded_at
        }));
    }

    async saveMedicalFile(recordId, fileName, filePath, mimeType) {
        const patientRes = await this.db.query(
            `SELECT patient_id FROM appointments WHERE id = $1`,
            [recordId]
        );

        if (!patientRes.rows.length) throw new Error("Patient not found");

        const patientId = patientRes.rows[0].patient_id;

        const res = await this.db.query(
            `INSERT INTO medical_files (patient_id, file_name, file_path, mime_type)
            VALUES ($1, $2, $3, $4)
            RETURNING id, file_name, file_path, mime_type, uploaded_at`,
            [patientId, fileName, filePath, mimeType]
        );

        const file = res.rows[0];

        return {
            id: file.id,
            filename: file.file_name,
            url: `${process.env.SERVER_URL}/${file.file_path.replace(/\\/g, "/")}`, 
            mime_type: file.mime_type,
            uploaded_at: file.uploaded_at
        };
    }

    async deleteFile(fileId) {
        const res = await this.db.query(
            `SELECT file_path FROM medical_files WHERE id = $1`,
            [fileId]
        );

        if (!res.rows.length) return false;

        const filePath = res.rows[0].file_path;

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        await this.db.query(`DELETE FROM medical_files WHERE id = $1`,
            [fileId]
        );

        return true;
    }

    async getTemplateDocs() {
        const dir = path.join(__dirname, "../../uploads/templates");

        if (!fs.existsSync(dir)) return [];

        const files = fs.readdirSync(dir);

        return files.map(name => ({
            filename: name,
            mime: "application/msword",
        }));
    }

    async getTemplateFilePath(filename) {
        const filePath = path.join(__dirname, "../../uploads/templates", filename);
        return filePath;
    }
}

module.exports = DoctorRepository;