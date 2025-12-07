const AdminRepository = require("../db/repositories/adminRepository");
const adminRepo = new AdminRepository();

module.exports = {
    async getAllDoctorsSchedule(req, res) {
        try {
            const date = req.params.date || new Date().toISOString().slice(0, 10);
            const schedule = await adminRepo.getAllDoctorsSchedule(date);
            res.json(schedule);
        } catch (err) {
            console.error("admin getAllDoctorsSchedule:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getDoctorSchedule(req, res) {
        try {
            const doctorId = parseInt(req.params.id, 10);
            const date = req.params.date;
            if (isNaN(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });

            const schedule = await adminRepo.getDoctorSchedule(doctorId, date);
            res.json(schedule);
        } catch (err) {
            console.error("admin getDoctorSchedule:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async manageDoctorSchedule(req, res) {
        const doctorId = parseInt(req.params.id, 10);
        const date = req.params.date;
        const scheduleData = req.body;
 
        try {
            const ok = await adminRepo.manageDoctorSchedule(doctorId, date, scheduleData);
            res.json({ message: 'Schedule updated', ok });
        } catch (err) {
            console.error('admin manageDoctorSchedule:', err);
            res.status(500).json({ message: err.message });
        }
    },

    async updateDoctorWorkHours(req, res) {
        try {
            const doctorId = parseInt(req.params.id, 10);
            const { date, start_time, end_time } = req.body;

            const ok = await adminRepo.updateDoctorWorkHours(doctorId, date, start_time, end_time);
            res.json({ message: "Work hours updated", ok });
        } catch (err) {
            console.error("admin updateDoctorWorkHours:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getPatientsList(req, res) {
        try {
            const patients = await adminRepo.getPatientsList();
            res.json(patients);
        } catch (e) {
            console.error("admin getPatientsList:", e);
            res.status(500).json({ error: "Server error" });
        }
    },
    
    async generateReports(req, res) {
        try {
            const { from, to } = req.query;
            if (!from || !to) return res.status(400).json({ message: "from and to dates required" });

            const report = await adminRepo.generateFinancialReport({ dateFrom: from, dateTo: to });
            res.json(report);
        } catch (err) {
            console.error("admin generateReports:", err);
            res.status(500).json({ message: "Server error" });
        }
    },
    
    async manageUsers(req, res) {
        try {
            const userId = parseInt(req.params.id, 10);
            if (isNaN(userId)) return res.status(400).json({ message: "Invalid user id" });

            if (req.method === "DELETE") {
                const deleted = await adminRepo.deleteUser(userId);
                if (!deleted) return res.status(404).json({ message: "User not found" });
                return res.json({ message: "User deleted", user: deleted });
            } else {
                const { name, phone, role } = req.body;
                const updated = await adminRepo.updateUser(userId, { name, phone, role });
                res.json({ message: "User updated", user: updated });
            }
        } catch (err) {
            console.error("admin manageUsers:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async listUsers(req, res) {
        try {
            const users = await adminRepo.getUsers();
            res.json(users);
        } catch (err) {
            console.error("admin listUsers:", err);
            res.status(500).json({ message: "Server error" });
        }
    }
};