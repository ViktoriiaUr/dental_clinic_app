const express = require("express");
const router = express.Router();

const auth = require("../middlewares/authMiddleware");
const role = require("../middlewares/roleMiddleware");

const adminController = require("../controllers/adminController");

router.get("/schedule/:date", auth, role("admin"), adminController.getAllDoctorsSchedule);
router.get("/doctors/:id/schedule/:date", auth, role("admin"), adminController.getDoctorSchedule);
router.put("/doctors/:id/schedule/:date", auth, role("admin"), adminController.manageDoctorSchedule);
router.put("/doctors/:id/work-hours", auth, role("admin"), adminController.updateDoctorWorkHours);

router.get("/patients-list", auth, role("admin"), adminController.getPatientsList)
router.get("/reports", auth, role("admin"), adminController.generateReports);
router.get("/users/:id", auth, role("admin"), adminController.manageUsers);
router.delete("/users/:id", auth, role("admin"), adminController.manageUsers);

module.exports = router;