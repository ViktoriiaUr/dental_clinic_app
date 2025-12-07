const express = require("express");
const router = express.Router({mergeParams: true});
const multer = require("multer");

const auth = require("../middlewares/authMiddleware");
const role = require("../middlewares/roleMiddleware");

const doctorController = require("../controllers/doctorController");

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, "uploads/files");
        },
        filename: (req, file, cb) => {
            cb(null, Date.now() + "-" + file.originalname);
        }
    })
});

router.get("/schedule/:date", auth, role("doctor"), doctorController.getDoctorSchedule);
router.post("/appointments", auth, role("doctor"), doctorController.createAppointmentForPatient);
router.delete("/appointments/:apptid", auth, role("doctor"), doctorController.cancelAppointment);
router.get("/appointments/:rid", auth, role("doctor"), doctorController.getAppointment);

router.get("/records/patients/:pid", auth, role("doctor"), doctorController.getPatientHistory);
router.get("/records/:rid", auth, role("doctor"), doctorController.getRecord);
router.post("/records/:rid", auth, role("doctor"), doctorController.createRecord);
router.put("/records/:rid", auth, role("doctor"), doctorController.updateRecord);

router.get("/records/:rid/files", auth, role("doctor"), doctorController.getMedicalFile);
router.post("/records/:rid/files", auth, role("doctor"), upload.single("file"), doctorController.uploadMedicalFile);
router.delete("/records/:rid/files/:fid", auth, role("doctor"), doctorController.deleteFile);
router.get("/records/:rid/act", auth, role("doctor"), doctorController.generateWorkAct);
router.get("/templates", auth, role("doctor"), doctorController.TemplateDocs);
router.get("/templates/:name", auth, role("doctor"), doctorController.downloadTemplateDoc);

router.get("/patients-list", auth, role("doctor"), doctorController.getPatientsList);
router.get("/procedures-list", auth, role("doctor"), doctorController.getBaseProcedures);
router.get("/additional-list", auth, role("doctor"), doctorController.getAdditionalServices);

module.exports = router;