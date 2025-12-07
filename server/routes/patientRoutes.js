const express = require("express");
const router = express.Router();

const auth = require("../middlewares/authMiddleware");
const role = require("../middlewares/roleMiddleware");

const patientController = require("../controllers/patientController");

router.get("/schedule/:date", auth, role("patient"), patientController.getSchedule);
router.get("/appointments", auth, role("patient"), patientController.getAppointmentHistory);
router.post("/appointments", auth, role("patient"), patientController.createAppointment);
router.delete("/appointments/:aid", auth, role("patient"), patientController.cancelAppointment);
router.get("/appointments/:aid/act", auth, role("patient"), patientController.generateWorkAct);
router.put("/profile", auth, role("patient"), patientController.updateProfile);

module.exports = router;