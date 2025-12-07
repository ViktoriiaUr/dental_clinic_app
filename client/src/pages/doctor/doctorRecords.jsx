import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import teethImg from "../../assets/teethFormula.jpg";
import MedicalFiles from "./doctorMedicalFiles";
import "../../styles/recordDetails.css";

const teethNumbers = [
  11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28,
  31,32,33,34,35,36,37,38,41,42,43,44,45,46,47,48,
  51,52,53,54,55,61,62,63,64,65,71,72,73,74,75,
  81,82,83,84,85
];

export default function DoctorRecordDetails() {
  const { id: doctorId, rid: recordId } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState(null);
  const [patient, setPatient] = useState({ name: "" });
  const [doctor, setDoctor] = useState({ name: "" });
  const [appointmentDate, setAppointmentDate] = useState(null);
  const [baseProcedures, setBaseProcedures] = useState([]);
  const [additionalServices, setAdditionalServices] = useState([]);
  const [selectedTooth, setSelectedTooth] = useState("");
  const [selectedProcedure, setSelectedProcedure] = useState(null);
  const [procedurePrice, setProcedurePrice] = useState(0);
  const [services, setServices] = useState([]);
  const [note, setNote] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);

  const [errors, setErrors] = useState({ tooth: false, procedure: false, general: "" });

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await axiosClient.get(`/doctors/${doctorId}/records/${recordId}`);
        const data = res.data;

        if (!data.exists) {
          const apptRes = await axiosClient.get(`/doctors/${doctorId}/appointments/${recordId}`);
          const appt = apptRes.data;

          setRecord({});
          setPatient({ name: appt?.patient_name || "" });
          setDoctor({ name: appt?.doctor_name || "" });
          setAppointmentDate(appt?.start_time ? new Date(appt.start_time) : null);

          setSelectedTooth("");
          setSelectedProcedure(null);
          setProcedurePrice(0);
          setServices([]);
          setNote("");
          setIsPaid(false);
          return;
        }
        
        setRecord(data);
        setPatient(data.patient);
        setDoctor(data.doctor);
        
        setAppointmentDate(data.start_time ? new Date(data.start_time) : null);
        setSelectedTooth(data.tooth_number || "");
        setSelectedProcedure(data.procedure_id || "");
        setProcedurePrice(data.procedure_price || 0);
        setServices(data.services || []);
        setNote(data.note || "");
        setIsPaid(data.is_paid || false);
      } catch (err) {
        console.error(err);
        alert("Не вдалося завантажити деталі запису");
      }
    }

    async function fetchProcedures() {
      try {
        const res = await axiosClient.get(`/doctors/${doctorId}/procedures-list`);
        setBaseProcedures(res.data || []);
        const svcRes = await axiosClient.get(`/doctors/${doctorId}/additional-list`);
        setAdditionalServices(svcRes.data || []);
      } catch (err) {
        console.error(err);
      }
    }

    fetchData();
    fetchProcedures();
  }, [doctorId, recordId, patient.id]);

  useEffect(() => {
    const servicesSum = services.reduce((sum, s) => {
      const svc = additionalServices.find(a => a.id === s.service_id);
      return sum + (svc ?Number(svc.price) : 0);
    }, 0);
    
    setTotalPrice(Number(procedurePrice || 0) + servicesSum);
  }, [procedurePrice, services, additionalServices]);


  function handleAddService() {
    setServices([...services, { service_id: null }]);
  }

  function handleServiceChange(index, value) {
    const updated = [...services];
    updated[index].service_id = value ? Number(value) : null;
    setServices(updated);
  }
  
  function handleProcedureChange(value) {
    const id = Number(value);
    setSelectedProcedure(id);
    const proc = baseProcedures.find(p => p.id === id);
    setProcedurePrice(proc ? Number(proc.base_price) : 0);
  }

  function validateForm() {
    const newErrors = { tooth: "", procedure: "" };
    if (!selectedTooth) newErrors.tooth = "Зуб, над яким проводились маніпуляції, є обов'язковим полем для заповнення";
    if (!selectedProcedure) newErrors.procedure = "Основна процедура є обов'язковим полем для заповнення";

    setErrors(newErrors);
    return !newErrors.tooth && !newErrors.procedure;
  }

  async function handleSave() {
    if (!validateForm()) return;
    try {
      const payload = {
        tooth_number: selectedTooth,
        procedure_id: selectedProcedure,
        services,
        note,
        is_paid: isPaid
      };

      if (!record?.id) {
        await axiosClient.post(`/doctors/${doctorId}/records/${recordId}`, payload);
      } else {
        await axiosClient.put(`/doctors/${doctorId}/records/${recordId}`, payload);
      }

      navigate(`/doctors/${doctorId}/schedule/${appointmentDate}`);
    } catch (err) {
      console.error(err);
      alert("Не вдалося зберегти зміни");
    }
  }

  if (!record || !patient || !doctor) return <p>Помилка завантаження</p>;

  return (
    <div className="record-details-page">
      <h2 className="page-title">Деталі прийому</h2>
      <p>Пацієнт: {patient.name}</p>
      <p>Лікар: {doctor.name}</p>
      <p>Дата прийому: {appointmentDate ? appointmentDate.toLocaleString() : "-"}</p>

      <section className="teeth-formula">
      <div className="teeth-set">
        <div className="form-row">
        <label>Зуб:</label>
            <select
              value={selectedTooth}
              onChange={e => setSelectedTooth(Number(e.target.value))}
                className={errors.tooth ? "input-error" : ""}
              >
          <option value="">Оберіть зуб</option>
              {teethNumbers.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            {errors.tooth && <p className="error-text">{errors.tooth}</p>}
          </div>
          
          <div className="form-row">
        <label>Основна процедура:</label>
            <select
              value={selectedProcedure || ""}
              onChange={e => handleProcedureChange(e.target.value)}
                className={errors.procedure ? "input-error" : ""}
            >
          <option value="">Оберіть процедуру</option>
          {baseProcedures.map(p => (
            <option key={p.id} value={p.id}>{p.name} - {p.base_price}₴</option>
          ))}
            </select>
            {errors.procedure && <p className="error-text">{errors.procedure}</p>}
      </div>

          <div className="additional-services">
        <label>Додаткові послуги</label>
        {services.map((s, idx) => (
          <div key={idx} className="form-row" style={{ marginTop: '6px' }}>
            <select value={s.service_id || ""} onChange={e => handleServiceChange(idx, e.target.value)}>
              <option value="">Оберіть послугу</option>
              {additionalServices.map(a => <option key={a.id} value={a.id}>{a.name} - {a.price}₴</option>)}
            </select>
          </div>
        ))}
        <button className="btn-add" onClick={handleAddService}>+ додати послугу</button>
          </div>
          <div className="form-row">
        <label>Коментар:</label>
        <textarea value={note} onChange={e => setNote(e.target.value)} />
      </div>
      </div>
      
      <div className="teeth-formula-wrap">
        <img src={teethImg} alt="FDI teeth formula" className="teeth-formula-img" />
      </div>
      </section>

      <div className="form-row">
        <label>Вартість:</label>
        <input type="number" value={totalPrice} readOnly />
      </div>

      <div className="form-row">
        <label>Статус оплати:</label>
        <select value={isPaid} onChange={e => setIsPaid(e.target.value === "true")}>
          <option value="false">Не сплачено</option>
          <option value="true">Сплачено</option>
        </select>
      </div>

      <MedicalFiles doctorId={doctorId} recordId={recordId} />
      <div className="buttons-row-back-save">
        <button className="btn" onClick={() => navigate(`/doctors/${doctorId}/schedule/${appointmentDate}`)}>Назад</button>
        <button className="btn" onClick={handleSave}>Зберегти зміни</button>
      </div>
    </div>
  );
}