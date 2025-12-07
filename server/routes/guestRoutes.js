const express = require("express");
const router = express.Router();

const guestController = require("../controllers/guestController");

router.get("/home", guestController.getHomePage);
router.post("/register", guestController.register);
router.post("/login", guestController.login);
router.get("/schedule/:date", guestController.getSchedule);

module.exports = router;