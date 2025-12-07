const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const GuestRepository = require("../db/repositories/guestRepository");
const guestRepo = new GuestRepository();

const SALT_ROUNDS = 10;
const JWT_EXPIRES_IN = '24h';

module.exports = {
    async getHomePage(req, res) {
        try {
            const info = await guestRepo.getHomeInfo();
            res.json(info);
        } catch (err) {
            console.error("getHomePage:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async register(req, res) {
        try {
            const { email, password, name, phone } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: "Email and password required" });
            }

            const existingEmail = await guestRepo.findUserByEmail(email);
            if (existingEmail) {
                return res.status(409).json({ message: "Email already registered" });
            }

            const existingName = await guestRepo.findUserByName(name);
            if (existingName) {
                return res.status(409).json({ message: "Name already registered" });
            }

            const hash = await bcrypt.hash(password, SALT_ROUNDS);
            const user = await guestRepo.createPatient({
                email,
                password_hash: hash,
                name: name || null,
                phone: phone || null
            });

            delete user.password_hash;

            res.status(201).json({ message: "Registration successful", user });
        } catch (err) {
            console.error("register:", err);
            res.status(500).json({ message: "Server error", error: err.message });
        }
    },

    async login(req, res) {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: "Email and password required" });
            }

            const user = await guestRepo.findUserByEmail(email);
            if (!user) return res.status(401).json({ message: "Invalid credentials" });

            const match = await bcrypt.compare(password, user.password_hash || "");
            if (!match) return res.status(401).json({ message: "Invalid credentials" });

            const token = jwt.sign(
                { id: user.id, role: user.role },
                process.env.JWT_SECRET, 
                { expiresIn: JWT_EXPIRES_IN }
            );
            
            delete user.password_hash;

            res.json({ message: "Authenticated", token, user });
        } catch (err) {
            console.error("login:", err);
            res.status(500).json({ message: "Server error", error: err.message });
        }
    },

    async getSchedule(req, res) {
        try {
            const date = req.params.date;
            const schedule = await guestRepo.getSchedule(date);
            res.json(schedule);
        } catch (err) {
            console.error("guest getSchedule:", err);
            res.status(500).json({ message: 'Server error' });
        }
    }
};