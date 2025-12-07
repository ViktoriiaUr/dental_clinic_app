require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const errorMiddleware = require("./middlewares/errorMiddleware");

const adminRoutes = require("./routes/adminRoutes");
const guestRoutes = require("./routes/guestRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const userRoutes = require("./routes/patientRoutes");

const app = express();

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

app.use("/api/admin", adminRoutes);
app.use("/api/guest", guestRoutes);
app.use("/api/doctors/:id", doctorRoutes);
app.use("/api/patients/:id", userRoutes);
app.use("/uploads/files", express.static(path.join(__dirname, "uploads/files")));

app.use(errorMiddleware);
module.exports = app;