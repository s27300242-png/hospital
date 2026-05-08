const STORAGE_KEY = "caredesk-hospital-state";

const seedState = {
  patients: [
    { id: "P-1001", name: "Aarav Mehta", age: 42, gender: "Male", phone: "+91 90000 11111", condition: "Hypertension", priority: "Observation" },
    { id: "P-1002", name: "Diya Sharma", age: 31, gender: "Female", phone: "+91 90000 22222", condition: "Viral fever", priority: "Stable" },
    { id: "P-1003", name: "Kabir Khan", age: 58, gender: "Male", phone: "+91 90000 33333", condition: "Chest pain", priority: "Critical" }
  ],
  doctors: [
    { id: "D-201", name: "Dr. Nisha Rao", department: "Cardiology", shift: "Morning", room: "OPD 1" },
    { id: "D-202", name: "Dr. Rohan Sen", department: "General Medicine", shift: "Evening", room: "OPD 4" },
    { id: "D-203", name: "Dr. Mira Kapoor", department: "Orthopedics", shift: "Night", room: "ER 2" }
  ],
  appointments: [
    { id: "A-3001", patientId: "P-1001", doctorId: "D-201", date: today(), time: "09:30", purpose: "Review", status: "Scheduled" },
    { id: "A-3002", patientId: "P-1002", doctorId: "D-202", date: today(), time: "11:00", purpose: "Consultation", status: "Checked in" }
  ],
  beds: Array.from({ length: 24 }, (_, index) => {
    const statuses = ["Available", "Occupied", "Cleaning", "Maintenance"];
    return { id: `B-${String(index + 1).padStart(2, "0")}`, ward: index < 8 ? "General" : index < 16 ? "ICU" : "Recovery", status: statuses[index % 4] };
  }),
  medicines: [
    { id: "M-401", name: "Paracetamol 500mg", stock: 180, price: 12, supplier: "MedSupply Co." },
    { id: "M-402", name: "Amoxicillin 250mg", stock: 65, price: 24, supplier: "HealthLine" },
    { id: "M-403", name: "Insulin Regular", stock: 24, price: 340, supplier: "CarePharma" }
  ],
  bills: [
    { id: "BILL-501", patientId: "P-1001", service: "Cardiology review", amount: 1800, status: "Unpaid" },
    { id: "BILL-502", patientId: "P-1002", service: "Consultation", amount: 700, status: "Paid" }
  ]
};

let state = loadState();
let activeView = "dashboard";
let query = "";

const views = Array.from(document.querySelectorAll(".view"));
const navLinks = Array.from(document.querySelectorAll(".nav-link"));
const title = document.querySelector("#pageTitle");
const toast = document.querySelector("#toast");
const searchInput = document.querySelector("#globalSearch");

function today() {
  return new Date().toISOString().slice(0, 10);
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : structuredClone(seedState);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function nextId(prefix, collection) {
  const next = collection.length + 1 + Math.floor(Date.now() % 1000);
  return `${prefix}-${next}`;
}

function patientName(id) {
  return state.patients.find((patient) => patient.id === id)?.name || "Unknown patient";
}

function doctorName(id) {
  return state.doctors.find((doctor) => doctor.id === id)?.name || "Unassigned";
}

function matchesSearch(record) {
  if (!query) return true;
  return Object.values(record).join(" ").toLowerCase().includes(query);
}

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

function statusClass(value) {
  return String(value).toLowerCase().replace(/\s+/g, "-");
}

function render() {
  title.textContent = activeView.charAt(0).toUpperCase() + activeView.slice(1);
  renderOptions();
  renderDashboard();
  renderPatients();
  renderAppointments();
  renderDoctors();
  renderBeds();
  renderPharmacy();
  renderBilling();
  renderReports();
}

function renderOptions() {
  const patientOptions = state.patients.map((patient) => `<option value="${patient.id}">${patient.name}</option>`).join("");
  document.querySelector("#appointmentPatient").innerHTML = patientOptions;
  document.querySelector("#billPatient").innerHTML = patientOptions;
  document.querySelector("#appointmentDoctor").innerHTML = state.doctors.map((doctor) => `<option value="${doctor.id}">${doctor.name} - ${doctor.department}</option>`).join("");
}

function renderDashboard() {
  const occupiedBeds = state.beds.filter((bed) => bed.status === "Occupied").length;
  const unpaid = state.bills.filter((bill) => bill.status === "Unpaid").reduce((sum, bill) => sum + Number(bill.amount), 0);
  const lowStock = state.medicines.filter((medicine) => Number(medicine.stock) < 30).length;
  const metrics = [
    ["Patients", state.patients.length],
    ["Appointments today", state.appointments.filter((item) => item.date === today()).length],
    ["Occupied beds", `${occupiedBeds}/${state.beds.length}`],
    ["Unpaid billing", money(unpaid)],
    ["Doctors on roster", state.doctors.length],
    ["Low stock items", lowStock],
    ["Available beds", state.beds.filter((bed) => bed.status === "Available").length],
    ["Critical patients", state.patients.filter((patient) => patient.priority === "Critical").length]
  ];
  document.querySelector("#metrics").innerHTML = metrics.map(([label, value]) => `<article class="metric"><span>${label}</span><strong>${value}</strong></article>`).join("");
  document.querySelector("#todayDate").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });

  const appointments = state.appointments.filter((item) => item.date === today()).sort((a, b) => a.time.localeCompare(b.time));
  document.querySelector("#todayAppointments").innerHTML = appointments.length
    ? appointments.map((item) => `<div class="timeline-item"><strong>${item.time} - ${patientName(item.patientId)}</strong><span>${doctorName(item.doctorId)} for ${item.purpose}</span></div>`).join("")
    : `<p class="empty-state">No appointments scheduled for today.</p>`;

  document.querySelector("#bedSummary").textContent = `${occupiedBeds} occupied`;
  document.querySelector("#bedMap").innerHTML = state.beds.slice(0, 12).map(bedTile).join("");
}

function renderPatients() {
  const patients = state.patients.filter(matchesSearch);
  document.querySelector("#patientCount").textContent = `${patients.length} shown`;
  document.querySelector("#patientRows").innerHTML = patients.map((patient) => `
    <tr>
      <td>${patient.id}</td>
      <td>${patient.name}</td>
      <td>${patient.age}</td>
      <td>${patient.condition}</td>
      <td><span class="status ${statusClass(patient.priority)}">${patient.priority}</span></td>
      <td><button class="mini-button" data-delete="patients" data-id="${patient.id}" type="button">Remove</button></td>
    </tr>
  `).join("");
}

function renderAppointments() {
  const appointments = state.appointments.filter((item) => matchesSearch({ ...item, patient: patientName(item.patientId), doctor: doctorName(item.doctorId) }));
  document.querySelector("#appointmentCount").textContent = `${appointments.length} shown`;
  document.querySelector("#appointmentRows").innerHTML = appointments.map((item) => `
    <tr>
      <td>${item.date}</td>
      <td>${item.time}</td>
      <td>${patientName(item.patientId)}</td>
      <td>${doctorName(item.doctorId)}</td>
      <td><span class="status ${statusClass(item.status)}">${item.status}</span></td>
      <td><button class="mini-button" data-delete="appointments" data-id="${item.id}" type="button">Cancel</button></td>
    </tr>
  `).join("");
}

function renderDoctors() {
  const doctors = state.doctors.filter(matchesSearch);
  document.querySelector("#doctorCount").textContent = `${doctors.length} shown`;
  document.querySelector("#doctorCards").innerHTML = doctors.map((doctor) => `
    <article class="doctor-card">
      <strong>${doctor.name}</strong>
      <span>${doctor.department}</span>
      <p>${doctor.shift} shift, ${doctor.room}</p>
      <button class="mini-button" data-delete="doctors" data-id="${doctor.id}" type="button">Remove</button>
    </article>
  `).join("");
}

function renderBeds() {
  const html = state.beds.map((bed) => `<button class="bed-tile" data-bed="${bed.id}" type="button">${bedTileContent(bed)}</button>`).join("");
  document.querySelector("#bedControlGrid").innerHTML = html;
}

function renderPharmacy() {
  const medicines = state.medicines.filter(matchesSearch);
  document.querySelector("#medicineCount").textContent = `${medicines.length} shown`;
  document.querySelector("#medicineRows").innerHTML = medicines.map((medicine) => `
    <tr>
      <td>${medicine.name}</td>
      <td>${medicine.stock}</td>
      <td>${money(medicine.price)}</td>
      <td>${medicine.supplier}</td>
      <td><button class="mini-button" data-delete="medicines" data-id="${medicine.id}" type="button">Remove</button></td>
    </tr>
  `).join("");
}

function renderBilling() {
  const bills = state.bills.filter((bill) => matchesSearch({ ...bill, patient: patientName(bill.patientId) }));
  const total = bills.reduce((sum, bill) => sum + Number(bill.amount), 0);
  document.querySelector("#billingTotal").textContent = money(total);
  document.querySelector("#billRows").innerHTML = bills.map((bill) => `
    <tr>
      <td>${bill.id}</td>
      <td>${patientName(bill.patientId)}</td>
      <td>${bill.service}</td>
      <td>${money(bill.amount)}</td>
      <td><span class="status ${statusClass(bill.status)}">${bill.status}</span></td>
      <td><button class="mini-button" data-delete="bills" data-id="${bill.id}" type="button">Remove</button></td>
    </tr>
  `).join("");
}

function renderReports() {
  const revenue = state.bills.filter((bill) => bill.status === "Paid").reduce((sum, bill) => sum + Number(bill.amount), 0);
  const pending = state.bills.filter((bill) => bill.status === "Unpaid").reduce((sum, bill) => sum + Number(bill.amount), 0);
  const reports = [
    ["Paid revenue", money(revenue)],
    ["Pending collections", money(pending)],
    ["Critical care load", state.patients.filter((patient) => patient.priority === "Critical").length],
    ["Medicine inventory value", money(state.medicines.reduce((sum, item) => sum + Number(item.stock) * Number(item.price), 0))],
    ["Bed occupancy", `${Math.round((state.beds.filter((bed) => bed.status === "Occupied").length / state.beds.length) * 100)}%`],
    ["Appointments logged", state.appointments.length]
  ];
  document.querySelector("#reportGrid").innerHTML = reports.map(([label, value]) => `<article class="report-card"><span>${label}</span><strong>${value}</strong></article>`).join("");
}

function bedTile(bed) {
  return `<div class="bed-tile">${bedTileContent(bed)}</div>`;
}

function bedTileContent(bed) {
  return `<strong>${bed.id}</strong><span>${bed.ward}</span><p><span class="status ${statusClass(bed.status)}">${bed.status}</span></p>`;
}

function readForm(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function resetForm(form) {
  form.reset();
  form.querySelector("input, select")?.focus();
}

function attachForm(id, handler) {
  document.querySelector(id).addEventListener("submit", (event) => {
    event.preventDefault();
    handler(readForm(event.currentTarget));
    saveState();
    render();
    resetForm(event.currentTarget);
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activeView = link.dataset.view;
    navLinks.forEach((item) => item.classList.toggle("active", item === link));
    views.forEach((view) => view.classList.toggle("active", view.id === activeView));
    render();
  });
});

searchInput.addEventListener("input", (event) => {
  query = event.target.value.trim().toLowerCase();
  render();
});

document.body.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete]");
  const bedButton = event.target.closest("[data-bed]");

  if (deleteButton) {
    const collection = deleteButton.dataset.delete;
    const id = deleteButton.dataset.id;
    state[collection] = state[collection].filter((item) => item.id !== id);
    saveState();
    render();
    notify("Record removed");
  }

  if (bedButton) {
    const order = ["Available", "Occupied", "Cleaning", "Maintenance"];
    const bed = state.beds.find((item) => item.id === bedButton.dataset.bed);
    bed.status = order[(order.indexOf(bed.status) + 1) % order.length];
    saveState();
    render();
    notify(`${bed.id} marked ${bed.status.toLowerCase()}`);
  }
});

document.querySelector("#resetDemo").addEventListener("click", () => {
  state = structuredClone(seedState);
  saveState();
  render();
  notify("Demo data restored");
});

attachForm("#patientForm", (data) => {
  state.patients.push({ id: nextId("P", state.patients), ...data });
  notify("Patient registered");
});

attachForm("#appointmentForm", (data) => {
  state.appointments.push({ id: nextId("A", state.appointments), ...data });
  notify("Appointment booked");
});

attachForm("#doctorForm", (data) => {
  state.doctors.push({ id: nextId("D", state.doctors), ...data });
  notify("Doctor added");
});

attachForm("#medicineForm", (data) => {
  state.medicines.push({ id: nextId("M", state.medicines), ...data });
  notify("Medicine saved");
});

attachForm("#billForm", (data) => {
  state.bills.push({ id: nextId("BILL", state.bills), ...data });
  notify("Bill generated");
});

document.querySelector('input[name="date"]').value = today();
render();
