const menuToggle = document.getElementById("menuToggle");
const nav = document.getElementById("nav");
menuToggle?.addEventListener("click", () => nav.classList.toggle("open"));
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));

const dateInput = document.querySelector('input[name="date"]');
if (dateInput) {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
  dateInput.min = localDate;
}

const form = document.getElementById("bookingForm");
const modal = document.getElementById("ticketModal");
const machine = document.getElementById("printerMachine");
const printerStatus = document.getElementById("printerStatus");
const printerStep = document.getElementById("printerStep");
const printerFootnote = document.getElementById("printerFootnote");
const printerActions = document.getElementById("printerActions");
const closeButtons = [document.getElementById("closeModal"), document.getElementById("closeModal2")];
let currentAppointment = null;
let printerTimers = [];

function makeAppointmentNumber() {
  const stamp = Date.now().toString().slice(-6);
  const random = Math.floor(10 + Math.random() * 90);
  return `SY-${stamp}${random}`;
}
function clearPrinterTimers() {
  printerTimers.forEach(clearTimeout);
  printerTimers = [];
}
function showModal() {
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function hideModal() {
  clearPrinterTimers();
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
function setPrinterStage(stage) {
  machine.dataset.stage = stage;
  if (stage === "processing") {
    printerStatus.textContent = "Processing appointment request...";
    printerStep.textContent = "01 — REQUEST RECEIVED";
    printerFootnote.textContent = "Vérification des informations de votre demande...";
    printerActions.hidden = true;
  } else if (stage === "printing") {
    printerStatus.textContent = "Generating your appointment ticket...";
    printerStep.textContent = "02 — GENERATING TICKET";
    printerFootnote.textContent = "Votre ticket est en cours de génération...";
    printerActions.hidden = true;
  } else {
    printerStatus.textContent = "Ticket ready — request saved locally.";
    printerStep.textContent = "03 — TICKET READY";
    printerFootnote.textContent = "Votre ticket est prêt. Téléchargez-le en PDF ou imprimez-le.";
    printerActions.hidden = false;
  }
}
function runPrinterAnimation() {
  clearPrinterTimers();
  machine.dataset.stage = "processing";
  setPrinterStage("processing");
  printerTimers.push(setTimeout(() => setPrinterStage("printing"), 750));
  printerTimers.push(setTimeout(() => setPrinterStage("complete"), 3000));
}
closeButtons.forEach(button => button?.addEventListener("click", hideModal));
modal?.addEventListener("click", event => { if (event.target === modal) hideModal(); });

form?.addEventListener("submit", event => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = Object.fromEntries(new FormData(form).entries());
  currentAppointment = {
    ...data,
    number: makeAppointmentNumber(),
    requestedAt: new Date().toLocaleString("fr-FR")
  };

  document.getElementById("ticketNumber").textContent = currentAppointment.number;
  const details = [
    ["PATIENT", currentAppointment.fullName],
    ["TÉLÉPHONE", currentAppointment.phone],
    ["E-MAIL", currentAppointment.email],
    ["SOIN", currentAppointment.service],
    ["PRATICIEN", currentAppointment.practitioner || "Premier praticien disponible"],
    ["DATE SOUHAITÉE", currentAppointment.date],
    ["DISPONIBILITÉ", currentAppointment.time]
  ];
  document.getElementById("ticketDetails").innerHTML = details.map(([label, value]) =>
    `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || "—")}</strong></div>`
  ).join("");

  showModal();
  runPrinterAnimation();
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

document.getElementById("downloadTicket")?.addEventListener("click", () => {
  if (!currentAppointment) return;
  if (!window.jspdf?.jsPDF) {
    window.print();
    return;
  }
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: "mm", format: "a5" });
  const blue = [8, 47, 232];
  pdf.setFillColor(...blue);
  pdf.rect(0, 0, 148, 12, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text("SYNERGY  /  DENTAL STUDIO", 14, 8);
  pdf.setTextColor(8, 12, 28);
  pdf.setFontSize(22);
  pdf.text("DEMANDE ENREGISTREE", 14, 31);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(95, 103, 122);
  pdf.text("Votre demande a ete creee. Le cabinet doit confirmer le creneau.", 14, 39, { maxWidth: 120 });
  pdf.setTextColor(...blue);
  pdf.setFont("courier", "bold");
  pdf.setFontSize(18);
  pdf.text(currentAppointment.number, 14, 55);
  pdf.setDrawColor(215, 220, 233);
  pdf.line(14, 62, 134, 62);
  const rows = [
    ["PATIENT", currentAppointment.fullName],
    ["TELEPHONE", currentAppointment.phone],
    ["EMAIL", currentAppointment.email],
    ["SOIN", currentAppointment.service],
    ["PRATICIEN", currentAppointment.practitioner || "Premier praticien disponible"],
    ["DATE SOUHAITEE", currentAppointment.date],
    ["DISPONIBILITE", currentAppointment.time]
  ];
  let y = 71;
  rows.forEach(([label, value]) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.5);
    pdf.setTextColor(125, 132, 148);
    pdf.text(label, 14, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor(15, 20, 35);
    pdf.text(String(value || "-"), 14, y + 5, { maxWidth: 118 });
    y += 14;
  });
  pdf.setDrawColor(...blue);
  pdf.line(14, 174, 134, 174);
  pdf.setFontSize(7.5);
  pdf.setTextColor(100, 108, 125);
  pdf.text("IMPORTANT : CE DOCUMENT N'EST PAS UNE CONFIRMATION DE RENDEZ-VOUS.", 14, 181, { maxWidth: 120 });
  pdf.text("SYNERGY DENTAL STUDIO  •  TANGER, MAROC", 14, 190);
  pdf.save(`ticket-${currentAppointment.number}.pdf`);
});

document.getElementById("printTicket")?.addEventListener("click", () => {
  if (!currentAppointment) return;
  window.print();
});

// Démonstration front-end : aucune donnée n'est encore envoyée au cabinet.
// Une API + base de données seront nécessaires pour enregistrer et confirmer réellement les rendez-vous.
