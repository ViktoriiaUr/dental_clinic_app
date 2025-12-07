require('dotenv').config();
const pool = require('../config/db');
const bcrypt = require('bcrypt');
const { faker } = require('@faker-js/faker');

const femaleFirstNames = [
  "Анна", "Марія", "Олена", "Катерина", "Наталія", "Ірина", "Софія", "Аліна", "Дарина"
];

const maleFirstNames = [
  "Олександр", "Максим", "Андрій", "Іван", "Богдан", "Тарас", "Роман", "Дмитро", "Владислав"
];

const femaleLastNames = [
  "Шевченко", "Ковальчук", "Бондаренко", "Ткаченко", "Кравченко", "Савченко", "Гнатюк"
];

const maleLastNames = [
  "Шевченко", "Коваленко", "Мельник", "Пономаренко", "Сидоренко", "Рибак", "Захарченко"
];

function getUkrainianName() {
  const isMale = Math.random() > 0.5;

  const firstName = isMale
    ? faker.helpers.arrayElement(maleFirstNames)
    : faker.helpers.arrayElement(femaleFirstNames);

  const lastName = isMale
    ? faker.helpers.arrayElement(maleLastNames)
    : faker.helpers.arrayElement(femaleLastNames);

  return `${firstName} ${lastName}`;
}

async function seed() {
    try {
        await pool.query(`DELETE FROM medical_record_services`);
        await pool.query(`ALTER SEQUENCE medical_record_services_id_seq RESTART WITH 1`);

        await pool.query(`DELETE FROM medical_records`);
        await pool.query(`ALTER SEQUENCE medical_records_id_seq RESTART WITH 1`);

        await pool.query(`DELETE FROM appointments`);
        await pool.query(`ALTER SEQUENCE appointments_id_seq RESTART WITH 1`);

        await pool.query(`DELETE FROM doctors`);
        await pool.query(`ALTER SEQUENCE doctors_id_seq RESTART WITH 1`);

        await pool.query(`DELETE FROM additional_services`);
        await pool.query(`ALTER SEQUENCE additional_services_id_seq RESTART WITH 1`);

        await pool.query(`DELETE FROM base_procedures`);
        await pool.query(`ALTER SEQUENCE base_procedures_id_seq RESTART WITH 1`);

        await pool.query(`DELETE FROM users`);
        await pool.query("ALTER SEQUENCE users_id_seq RESTART WITH 1;");

        const adminPassword = await bcrypt.hash("admin123", 10);
        const doctorPassword = await bcrypt.hash("doctor123", 10);
        const patientPassword = await bcrypt.hash("client123", 10);
        
        await pool.query(
            `INSERT INTO users (name, email, phone, role, password_hash)
            VALUES ($1, $2, $3, $4, $5);`,
            ["Адміністратор системи", "admin@clinic.com", "+380661259845", "admin", adminPassword]
        );
        
        const doctorIds = [];
        for (let i = 0; i < 3; i++) {
            const name = getUkrainianName();
            const email = `doctor${i + 1}@gmail.com`;
            const phone = `+380${faker.string.numeric(9)}`;

            const userRes = await pool.query(
                `INSERT INTO users (email, password_hash, role, name, phone) 
                VALUES ($1,$2,$3,$4,$5) RETURNING id`,
                [email, doctorPassword, 'doctor', name, phone]
            );

            const userId = userRes.rows[0].id;

            const specialization = faker.helpers.arrayElement(['Терапевт-ортопед', 'Хірург', 'Ортодонт']);
            const docRes = await pool.query(
                `INSERT INTO doctors (user_id, specialization)
                VALUES ($1, $2) RETURNING id`,
                [userId, specialization]
            );
            
            const doctorId = docRes.rows[0].id;
            
            doctorIds.push(doctorId);
        }

        const patientIds = [];
        for (let i = 0; i < 20; i++) {
            const name = getUkrainianName();
            const email = `patient${i + 1}@gmail.com`;
            const phone = `+380${faker.string.numeric(9)}`;

            const res = await pool.query(
                `INSERT INTO users (email, password_hash, role, name, phone) 
                VALUES ($1,$2,$3,$4,$5) RETURNING id`,
                [email, patientPassword, 'patient', name, phone]
            );
            patientIds.push(res.rows[0].id);
        }
      
        const base_procedures = [
            { name: "Лікування пульпіту", base_price: 50 },
            { name: "Лікування періодонтиту", base_price: 100 },
            { name: "Фотополімерна пломба, армована скловолокном", base_price: 1200 },
            { name: "Видалення кореня одно-, двох кореневого зуба (легке)", base_price: 800 },
            { name: "Видалення кореня одно-, двох кореневого зуба (складне)", base_price: 1400 },
            { name: "Видалення кореня багато кореневого зуба (легке)", base_price: 1200 },
            { name: "Видалення кореня багато кореневого зуба (складне)", base_price: 2200 },
            { name: "Апаратне відбілювання зубів", base_price: 800 },
            { name: "Зняття зубних відкладень", base_price: 3000 },
            { name: "Процедура зміцнення емалі фторовмісними лаками", base_price: 1700 },
            { name: "Вінір керамічний", base_price: 4950 },
            { name: "Коронка керамічне безметалова", base_price: 6380 },
            { name: "Металокерамічна коронка", base_price: 4255 },
            { name: "Суцільнолита коронка", base_price: 5100 },
        ];

        const procedureIds = [];
        for (const proc of base_procedures) {
            const res = await pool.query(
                `INSERT INTO base_procedures (name, base_price) VALUES ($1, $2) RETURNING id`,
                [proc.name, proc.base_price]
            );
            procedureIds.push(res.rows[0].id);
        }

        const services = [
            { name: "Рентген", price: 100 },
            { name: "Анестезія ін'єкційна", price: 300 },
            { name: "Анестезія аплікаційна", price: 100 },
            { name: "Зашивання рани/накладання швів", price: 400 },
            { name: "Додатковий шовний матеріал", price: 200 },
            { name: "Використання роторозширювача Optragate", price: 200 },
            { name: "Використання гемостатичної губки", price: 300 }
        ];

        const serviceIds = [];
        for (const svc of services) {
            const res = await pool.query(
                `INSERT INTO additional_services (name, price) VALUES ($1, $2) RETURNING id`,
                [svc.name, svc.price]
            );
            serviceIds.push(res.rows[0].id);
        }


        for (let i = 0; i < 50; i++) {
            const patientId = faker.helpers.arrayElement(patientIds);
            const doctorId = faker.helpers.arrayElement(doctorIds);
            const procedureId = faker.helpers.arrayElement(procedureIds);

            const startTime = faker.date.soon(30);
            const endTime = new Date(startTime.getTime() + 30 * 60 * 1000); 

            const status = faker.helpers.arrayElement(['сплачено', 'не сплачено', 'скасовано']);
            const note = faker.lorem.sentence();
            const total_price = base_procedures[procedureId % base_procedures.length].base_price;

            await pool.query(
                `INSERT INTO appointments (patient_id, doctor_id, start_time, end_time, status) 
                VALUES ($1, $2, $3, $4, $5)`,
                [patientId, doctorId, startTime, endTime, status]
            );

            const tooth_number = faker.number.int({ min: 11, max: 48 });
            const is_paid = faker.helpers.arrayElement([true, false]);
            const medicalRes = await pool.query(
                `INSERT INTO medical_records (patient_id, doctor_id, tooth_number, procedure_id, note, total_price, is_paid) 
                VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
                [patientId, doctorId, tooth_number, procedureId, note, total_price, is_paid]
            );

            const recordId = medicalRes.rows[0].id;

            const selectedServices = faker.helpers.arrayElements(serviceIds, faker.number.int({ min: 0, max: 2 }));
            for (const sid of selectedServices) {
                await pool.query(
                    `INSERT INTO medical_record_services (record_id, service_id) VALUES ($1,$2)`,
                    [recordId, sid]
                );
            }
        }

        console.log("All data generated.");
        pool.end();
    } catch (err) {
        console.error(err);
        pool.end();
    }
}

seed();