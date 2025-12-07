require('dotenv').config();
const pool = require('../config/db');

const sql = `CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    role VARCHAR(50) NOT NULL, -- 'patient', 'doctor', 'admin'
    name VARCHAR(255),
    phone VARCHAR(50)
);

CREATE TABLE doctors (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users (id),
    specialization VARCHAR(255)
);

CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES users (id),
    doctor_id INT REFERENCES doctors (id),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP
);

CREATE TABLE work_hours (
    id SERIAL PRIMARY KEY,
    doctor_id INT REFERENCES doctors(id),
    date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    UNIQUE(doctor_id, date)
);

CREATE TABLE base_procedures (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    base_price NUMERIC(10, 2) NOT NULL
);

CREATE TABLE additional_services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL
);

CREATE TABLE medical_records (
    id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES users (id),
    doctor_id INT REFERENCES doctors (id),
    tooth_number INT NOT NULL,
    procedure_id INT NOT NULL REFERENCES base_procedures (id),
    note TEXT,
    total_price NUMERIC(10, 2) NOT NULL,
    is_paid BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT now()
);

ALTER TABLE medical_records
ADD CONSTRAINT tooth_number_check
CHECK (tooth_number IN (
11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28,
31,32,33,34,35,36,37,38,41,42,43,44,45,46,47,48,
51,52,53,54,55,61,62,63,64,65,71,72,73,74,75,
81,82,83,84,85
));

CREATE TABLE medical_record_services (
    id SERIAL PRIMARY KEY,
    record_id INT REFERENCES medical_records (id) ON DELETE CASCADE,
    service_id INT REFERENCES additional_services (id)
);

CREATE TABLE medical_files (
    id SERIAL PRIMARY KEY,
    patient_id INT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    uploaded_at TIMESTAMP DEFAULT NOW(),
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
);
`;

pool.query(sql).then(() => {
    console.log("Tables created successfully");
    pool.end();
})
    .catch(err => {
        console.error(err);
        pool.end();
    });