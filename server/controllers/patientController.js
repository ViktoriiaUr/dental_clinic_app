const PatientRepository = require("../db/repositories/patientRepository");
const patientRepo = new PatientRepository();
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

module.exports = {
    async getSchedule(req, res) {
        try {
            const date = req.params.date;
            const patient_id = parseInt(req.user.id, 10);
            const schedule = await patientRepo.getSchedule(patient_id, date);
            res.json(schedule);
        } catch (err) {
            console.error("patient getSchedule:", err);
            res.status(500).json({ message: 'Server error' });
        }
    },

    async createAppointment(req, res) {
        try {
            const patient_id = req.user.id;
            const { doctor_id, start_time } = req.body;
            if (!doctor_id || !start_time) {
                return res.status(400).json({ message: "doctor_id and start_time required" });
            }

            const created = await patientRepo.createAppointment({ patient_id, doctor_id, start_time });
            res.status(201).json(created);
        } catch (err) {
            console.error("patient createAppointment:", err);
            res.status(500).json({ message: 'Server error' });
        }
    },

    async cancelAppointment(req, res) {
        try {
            const appointmentId = parseInt(req.params.aid, 10);
            if (isNaN(appointmentId)) return res.status(400).json({ message: "Invalid appointment id" });

            const deleted = await patientRepo.cancelAppointment(appointmentId);
            if (!deleted) return res.status(404).json({ message: "Appointment not found" });

            res.status(201).json(deleted);
        } catch (err) {
            console.error("patient cancelAppointment:", err);
            res.status(500).json({ message: 'Server error' });
        }
    },

    async getAppointmentHistory(req, res) {
        try {
            const patientId = req.user.id;
            const records= await patientRepo.getAppointmentHistory(patientId);
            res.json(records);
        } catch (err) {
            console.error("patient getAppointmentHistory:", err);
            res.status(500).json({ message: 'Server error' });
        }
    },

    async generateWorkAct(req, res) {
        try {
            const recordId = parseInt(req.params.aid, 10);
            if (isNaN(recordId))
                return res.status(400).json({ message: "Invalid record id" });

            const data = await patientRepo.getAppointmentFullInfo(recordId);
            if (!data)
                return res.status(404).json({ message: "Record not found" });

            const tmpDir = path.join(__dirname, "..", "tmp");
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

            const fileName = `work_act_${recordId}_${Date.now()}.pdf`;
            const filePath = path.join(tmpDir, fileName);

            const doc = new PDFDocument({ margin: 50 });
            const stream = fs.createWriteStream(filePath);
            doc.pipe(stream);

            const fontPath = path.join(__dirname, "..", "assets", "fonts", "Roboto-Regular.ttf");
            doc.font(fontPath);

            doc.fontSize(16).text("Акт виконаних робіт", { align: "center" });
            doc.moveDown(2);

            doc.fontSize(12)
                .text(`Номер запису: ${data.record_id}`)
                .text(`Дата та час: ${new Date(data.start_time).toLocaleString()}`)
                .text(`Пацієнт: ${data.patient_name}`)
                .text(`Лікар: ${data.doctor_name}`)
                .moveDown();

            doc.fontSize(14).text("Основна процедура", { underline: true });
            doc.moveDown(0.5);

            doc.fontSize(12)
                .text(`${data.procedure_name}: ${data.procedure_price} грн`)
                .moveDown();

            doc.fontSize(14).text("Додаткові послуги", { underline: true });
            doc.moveDown(0.5);

            if (data.services.length === 0) {
                doc.fontSize(12).text("- відсутні");
            } else {
                data.services.forEach(s => {
                    doc.fontSize(12).text(`${s.name}: ${s.price} грн`);
                });
            }

            doc.moveDown();

            doc.fontSize(14).text("Загальна вартість", { underline: true });
            doc.moveDown(0.5);
            doc.fontSize(12).text(`${data.total_price} грн`);

            doc.end();

            stream.on("finish", () => {
                res.download(filePath, fileName, err => {
                    if (err) console.error("download error:", err);
                });
            });

        } catch (err) {
            console.error("doctor generateWorkAct:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async updateProfile(req, res) {
        try {
            const userId = req.user.id;
            const { name, phone } = req.bode;
            const updated = await patientRepo.updateProfile(userId, { name, phone });
            res.json({ message: "Profile updated", user: updated });
        } catch (err) {
            console.error("patient updateProfile:", err);
            res.status(500).json({ message: 'Server error' });
        }
    }
};