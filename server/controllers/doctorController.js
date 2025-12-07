const DoctorRepository = require("../db/repositories/doctorRepository");
const doctorRepo = new DoctorRepository();
const PatientRepository = require("../db/repositories/patientRepository");
const patientRepo = new PatientRepository();
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

module.exports = {
   async getDoctorSchedule(req, res) {
        try {
            const doctorId = parseInt(req.params.id, 10);
            const date = req.params.date;
            if (isNaN(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });

            const schedule = await doctorRepo.getDoctorSchedule(doctorId, date);
            res.json(schedule);
        } catch (err) {
            console.error("doctor getDoctorSchedule:", err);
            res.status(500).json({ message: "Server error"});
        }
    },

    async getPatientsList(req, res) {
        try {
            const patients = await doctorRepo.getPatientsList();
            res.json(patients);
        } catch (e) {
            console.error("admin getPatientsList:", e);
            res.status(500).json({ error: "Server error" });
        }
    },

    async createAppointmentForPatient(req, res) {
        try {
            const doctor_user_id = parseInt(req.params.id, 10); 
            const { patient_id, start_time } = req.body;
            const patientId = parseInt(patient_id, 10);

            if (isNaN(doctor_user_id) || isNaN(patientId) || !start_time) {
                return res.status(400).json({ message: "Invalid input" });
            }

            const appt = await doctorRepo.createAppointmentForPatient({ doctor_user_id, patient_id: patientId, start_time });
            res.status(201).json(appt);
        } catch (err) {
            console.error("doctor createAppointmentForPatient:", err);
            res.status(500).json({ message: 'Server error' });
        }
    },

    async cancelAppointment(req, res) {
        try {
            const apptId = parseInt(req.params.apptid, 10);
            const canceled = await doctorRepo.cancelAppointment(apptId);
            res.status(201).json(canceled);
        } catch (err) {
            console.error("doctor cancelAppointment:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getAppointment(req, res) {
        try {
            const appointmentId = parseInt(req.params.rid, 10);

            const appointment = await doctorRepo.getAppointmentById(appointmentId);

            if (!appointment) {
                return res.status(404).json({ message: "Appointment not found" });
            }

            res.json({
                patient_name: appointment.patient_name,
                doctor_name: appointment.doctor_name,
                start_time: appointment.start_time
            });

        } catch (err) {
            console.error("doctor getAppointment:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getRecord(req, res) {
        try {
            const recordId = parseInt(req.params.rid, 10);

            const record = await doctorRepo.getRecordById(recordId);

            if (!record) {
                return res.json({ exists: false });
            }

            res.json({
                exists: true,
                id: record.id,
                start_time: record.start_time,
                tooth_number: record.tooth_number,
                procedure_id: record.procedure_id,
                procedure_price: record.procedure_price,
                is_paid: record.is_paid,
                note: record.note,
                services: record.services,
                total_price: record.total_price,
                patient: { id: record.patient_id, name: record.patient_name },
                doctor: { id: record.doctor_id, name: record.doctor_name }
            });

        } catch (err) {
            console.error("doctor getRecord:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async createRecord(req, res) {
        try {
            const doctor_user_id = req.user.id;
            const recordId = parseInt(req.params.rid, 10);

            const {
                tooth_number,
                procedure_id,
                services,
                note,
                is_paid
            } = req.body;

            const newRec = await doctorRepo.createRecord({
                doctor_user_id,
                recordId,
                tooth_number,
                procedure_id,
                services,
                note,
                is_paid
            });

            res.status(201).json(newRec);

        } catch (err) {
            console.error("doctor createRecord:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async updateRecord(req, res) {
        try {
            const doctor_user_id = req.user.id;
            const recordId = parseInt(req.params.rid, 10);

            const {
                tooth_number,
                procedure_id,
                services,
                note,
                is_paid
            } = req.body;

            const updated = await doctorRepo.updateRecord({
                doctor_user_id,
                recordId,
                tooth_number,
                procedure_id,
                services,
                note,
                is_paid
            });

            res.json(updated);
        } catch (err) {
            console.error("doctor updateRecord:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getPatientHistory(req, res) {
        try {
            const patientId = parseInt(req.params.pid, 10);
            if (isNaN(patientId)) return res.status(400).json({ message: "Invalid patient id" });

            const records = await patientRepo.getAppointmentHistory(patientId);
            res.json(records);
        } catch (err) {
            console.error("doctor getPatientHistory:", err);
            res.status(500).json({ message: 'Server error' });
        }
    },

    async getBaseProcedures(req, res) {
        try {
            const procedures = await doctorRepo.getBaseProcedures();
            res.json(procedures);
        } catch (err) {
            console.error("doctor getBaseProcedures:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getAdditionalServices(req, res) {
        try {
            const services = await doctorRepo.getAdditionalServices();
            res.json(services);
        } catch (err) {
            console.error("doctor getAdditionalServices:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getMedicalFile(req, res) {
        try {
            const recordId = parseInt(req.params.rid, 10);
            const files = await doctorRepo.getMedicalFiles(recordId);

            if (!files.length) {
                return res.json([]);
            }

            res.json(files);
        } catch (err) {
            console.error("doctor getMedicalFile:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async uploadMedicalFile(req, res) {
        try {
            const recordId = parseInt(req.params.rid, 10);
            if (!req.file) {
                return res.status(400).json({ message: "File not uploaded" });
            }

            const fileName = req.file.originalname;
            const filePath = req.file.path.replace(/\\/g, "/");
            const mimeType = req.file.mimetype;

            const savedFile = await doctorRepo.saveMedicalFile(recordId, fileName, filePath, mimeType);

            res.status(201).json(savedFile);
        } catch (err) {
            console.error("doctor uploadMedicalFile:", err);
            res.status(500).json({ message: "Server error" });
        }

    },

    async deleteFile(req, res) {
        try {
            const fileId = parseInt(req.params.fid, 10);
            if (isNaN(fileId)) return res.status(400).json({ message: "Invalid file id" });

            const deleted = await doctorRepo.deleteFile(fileId);
            if (!deleted) return res.status(404).json({ message: "File not found" });

            res.status(201).json(deleted);
        } catch (err) {
            console.error("doctor deleteFile:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async TemplateDocs(req, res) {
        try {
            const doctorId = parseInt(req.params.id, 10);
            const docs = await doctorRepo.getTemplateDocs();
            res.json(docs);
        } catch (err) {
            console.error("TemplateDocs error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async downloadTemplateDoc(req, res) {
        try {
            const doctorId = parseInt(req.params.id, 10);
            const filename = req.params.name;

            const filePath = await doctorRepo.getTemplateFilePath(filename);

            if (!filePath || !fs.existsSync(filePath)) {
                return res.status(404).json({ message: "File not found" });
            }

            res.download(filePath, filename);
        } catch (err) {
            console.error("downloadTemplateDoc error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async generateWorkAct(req, res) {
        try {
            const recordId = parseInt(req.params.rid, 10);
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
    }
}