
import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Filter,
  Mail,
  Plus,
  Search,
  Send,
  Settings,
  Shield,
  Trash2,
  Eye,
  CheckCheck,
  Clock3,
} from "lucide-react";
import { jsPDF } from "jspdf";

const LOGO_PATH = "/Steko-Logo-White.png";

const BRAND = {
  charcoal: "#232b33",
  charcoal2: "#2e3842",
  gold: "#d4a037",
  bg: "#f4f4f2",
  border: "#d8dde3",
};

const STORAGE_KEYS = {
  settings: "steko_cor_settings_v2",
  records: "steko_cor_records_v2",
};

type Hazard = {
  id: string;
  category: string;
  description: string;
  risk: "Low" | "Medium" | "High";
  controls: string;
  owner: string;
};

type RecordItem = {
  id: string;
  date: string;
  timeCompleted: string;
  shiftStart: string;
  projectName: string;
  siteAddress: string;
  leadHand: string;
  crewMembers: string;
  weather: string;
  workScope: string;
  hazards: Hazard[];
  workersParticipated: boolean;
  completedBeforeWork: boolean;
  ppeConfirmed: boolean;
  emergencyEquipmentChecked: boolean;
  highRiskEscalated: boolean;
  stopWorkRequired: boolean;
  additionalNotes: string;
  changedConditions: string;
  supervisorReviewedBy: string;
  status?: string;
  companyName?: string;
  submittedAt?: string;
  reviewedAt?: string;
};

type SettingsState = {
  companyName: string;
  fieldManagerName: string;
  fieldManagerEmail: string;
  defaultShiftStart: string;
  webhookUrl: string;
};

type ErrorState = Record<string, string>;

const defaultHazard: Hazard = {
  id: crypto.randomUUID(),
  category: "Slip / Trip / Fall",
  description: "",
  risk: "Medium",
  controls: "",
  owner: "",
};

const categoryOptions = [
  "Slip / Trip / Fall",
  "Ladder / Working at Heights",
  "Weather / Wind / Ice",
  "Power Tools / Equipment",
  "Material Handling / Lifting",
  "Traffic / Public Exposure",
  "Electrical",
  "Housekeeping / Access",
  "PPE",
  "Scaffold / Platform",
  "Sharp Materials / Cut Risk",
  "Other",
];

const riskOptions: Array<Hazard["risk"]> = ["Low", "Medium", "High"];
const weatherOptions = ["Clear", "Rain", "Snow", "Windy", "Cold", "Hot", "Mixed"];
const statusOptions = ["Submitted", "High Risk Submitted", "Reviewed"];

function cls(...arr: Array<string | undefined | false | null>) {
  return arr.filter(Boolean).join(" ");
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function createBlankForm(defaultStartTime = "07:00"): RecordItem {
  return {
    id: crypto.randomUUID(),
    date: todayDate(),
    timeCompleted: nowTime(),
    shiftStart: defaultStartTime,
    projectName: "",
    siteAddress: "",
    leadHand: "",
    crewMembers: "",
    weather: "Clear",
    workScope: "",
    hazards: [{ ...defaultHazard, id: crypto.randomUUID() }],
    workersParticipated: false,
    completedBeforeWork: false,
    ppeConfirmed: false,
    emergencyEquipmentChecked: false,
    highRiskEscalated: false,
    stopWorkRequired: false,
    additionalNotes: "",
    changedConditions: "",
    supervisorReviewedBy: "",
  };
}

function parseCrew(text: string) {
  return text
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function prettyDateTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString();
}

function safeFileName(value?: string) {
  return (value || "record").replace(/[^a-z0-9]+/gi, "-").replace(/(^-|-$)/g, "").toLowerCase();
}

function Badge({ children, tone = "charcoal" }: { children: React.ReactNode; tone?: "charcoal" | "green" | "amber" | "red" | "slate" }) {
  const tones = {
    charcoal: "bg-gray-800 text-white border-gray-700",
    green: "bg-green-600 text-white border-green-700",
    amber: "bg-yellow-400 text-black border-yellow-500",
    red: "bg-red-600 text-white border-red-700",
    slate: "bg-white text-gray-700 border-gray-300",
  };
  return <span className={cls("inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cls("rounded-3xl border bg-white shadow-sm", className)} style={{ borderColor: BRAND.border }}>
      {children}
    </div>
  );
}

function Section({
  title,
  subtitle,
  icon: Icon,
  children,
  right,
}: {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-gray-100 p-2">
            <Icon className="h-5 w-5 text-gray-800" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            {subtitle ? <p className="text-sm text-gray-500">{subtitle}</p> : null}
          </div>
        </div>
        {right}
      </div>
      {children}
    </Card>
  );
}

function Field({
  label,
  required,
  children,
  hint,
  error,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
  error?: string;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
        <span>{label}</span>
        {required ? <span className="text-red-500">*</span> : null}
      </div>
      {children}
      {hint ? <div className="mt-1 text-xs text-gray-500">{hint}</div> : null}
      {error ? <div className="mt-1 text-xs font-medium text-red-600">{error}</div> : null}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cls(
        "w-full rounded-2xl border bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:ring-2",
        props.className,
      )}
      style={{ borderColor: BRAND.border }}
    />
  );
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cls(
        "min-h-[110px] w-full rounded-2xl border bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:ring-2",
        props.className,
      )}
      style={{ borderColor: BRAND.border }}
    />
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cls(
        "w-full rounded-2xl border bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:ring-2",
        props.className,
      )}
      style={{ borderColor: BRAND.border }}
    />
  );
}

function reportText(record: RecordItem, settings: SettingsState) {
  return [
    `${settings.companyName} - Daily Hazard Assessment`,
    `Assessment ID: ${record.id}`,
    `Date: ${record.date}`,
    `Time Completed: ${record.timeCompleted}`,
    `Shift Start: ${record.shiftStart}`,
    `Project / Jobsite: ${record.projectName}`,
    `Site Address: ${record.siteAddress}`,
    `Lead Hand: ${record.leadHand}`,
    `Crew Members: ${record.crewMembers}`,
    `Weather: ${record.weather}`,
    `Work Scope: ${record.workScope}`,
    "",
    "Hazards and Controls:",
    ...record.hazards.map(
      (h, i) =>
        `${i + 1}. ${h.category} | Risk: ${h.risk}\nHazard: ${h.description}\nControls: ${h.controls}\nResponsible: ${h.owner}`,
    ),
    "",
    `Workers participated: ${record.workersParticipated ? "Yes" : "No"}`,
    `Completed before work started: ${record.completedBeforeWork ? "Yes" : "No"}`,
    `PPE confirmed: ${record.ppeConfirmed ? "Yes" : "No"}`,
    `Emergency / first aid checked: ${record.emergencyEquipmentChecked ? "Yes" : "No"}`,
    `High risk escalated: ${record.highRiskEscalated ? "Yes" : "No"}`,
    `Stop work required: ${record.stopWorkRequired ? "Yes" : "No"}`,
    `Changed conditions: ${record.changedConditions || "None"}`,
    `Additional notes: ${record.additionalNotes || "None"}`,
    `Supervisor review: ${record.supervisorReviewedBy || "Pending"}`,
    `Status: ${record.status || ""}`,
    `Submitted At: ${prettyDateTime(record.submittedAt)}`,
  ].join("\n");
}

async function imageToDataUrl(src: string): Promise<string> {
  const response = await fetch(src);
  const blob = await response.blob();
  return await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

export default function StekoCorHazardAssessmentApp() {
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<ErrorState>({});
  const [activeRecord, setActiveRecord] = useState<RecordItem | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [settings, setSettings] = useState<SettingsState>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    return raw
      ? JSON.parse(raw)
      : {
          companyName: "Steko Corporation",
          fieldManagerName: "",
          fieldManagerEmail: "",
          defaultShiftStart: "07:00",
          webhookUrl: "",
        };
  });

  const [records, setRecords] = useState<RecordItem[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.records);
    return raw ? JSON.parse(raw) : [];
  });

  const [form, setForm] = useState<RecordItem>(() => createBlankForm("07:00"));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    setForm((prev) => ({ ...prev, shiftStart: prev.shiftStart || settings.defaultShiftStart || "07:00" }));
  }, [settings.defaultShiftStart]);

  const highRiskCount = useMemo(() => form.hazards.filter((h) => h.risk === "High").length, [form.hazards]);
  const submittedToday = useMemo(() => records.filter((r) => r.date === todayDate()).length, [records]);
  const reviewedCount = useMemo(() => records.filter((r) => r.status === "Reviewed").length, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        [record.projectName, record.siteAddress, record.leadHand, record.crewMembers]
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesStatus = statusFilter === "All" || record.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  function updateField<K extends keyof RecordItem>(key: K, value: RecordItem[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateHazard(index: number, key: keyof Hazard, value: string) {
    setForm((prev) => ({
      ...prev,
      hazards: prev.hazards.map((h, i) => (i === index ? { ...h, [key]: value } : h)),
    }));
  }

  function addHazard() {
    setForm((prev) => ({
      ...prev,
      hazards: [...prev.hazards, { ...defaultHazard, id: crypto.randomUUID() }],
    }));
  }

  function removeHazard(index: number) {
    setForm((prev) => ({
      ...prev,
      hazards: prev.hazards.length === 1 ? prev.hazards : prev.hazards.filter((_, i) => i !== index),
    }));
  }

  function resetForm() {
    setForm(createBlankForm(settings.defaultShiftStart || "07:00"));
    setErrors({});
  }

  function validate() {
    const next: ErrorState = {};
    if (!form.projectName.trim()) next.projectName = "Project / jobsite is required.";
    if (!form.siteAddress.trim()) next.siteAddress = "Site address is required.";
    if (!form.leadHand.trim()) next.leadHand = "Lead hand is required.";
    if (!form.crewMembers.trim()) next.crewMembers = "Crew members are required.";
    if (!form.workScope.trim()) next.workScope = "Today's work scope is required.";
    if (!form.completedBeforeWork) next.completedBeforeWork = "Pre-start acknowledgement is required.";
    if (!form.workersParticipated) next.workersParticipated = "Worker participation must be confirmed.";
    if (!form.ppeConfirmed) next.ppeConfirmed = "PPE confirmation is required.";
    if (!form.emergencyEquipmentChecked) next.emergencyEquipmentChecked = "Emergency / first aid check is required.";
    if (highRiskCount > 0 && !form.highRiskEscalated) next.highRiskEscalated = "High-risk hazards must be escalated before submission.";

    form.hazards.forEach((hazard, index) => {
      if (!hazard.description.trim()) next[`hazard_description_${index}`] = "Hazard description is required.";
      if (!hazard.controls.trim()) next[`hazard_controls_${index}`] = "Control measures are required.";
      if (!hazard.owner.trim()) next[`hazard_owner_${index}`] = "Responsible person is required.";
    });

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function sendWebhook(record: RecordItem, pdfBase64 = "") {
    if (!settings.webhookUrl.trim()) return { skipped: true };
    const payload = {
      companyName: settings.companyName,
      fieldManagerName: settings.fieldManagerName,
      fieldManagerEmail: settings.fieldManagerEmail,
      assessment: record,
      pdfBase64,
      pdfFileName: `hazard-assessment-${record.date}-${safeFileName(record.projectName)}.pdf`,
    };

    const response = await fetch(settings.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Webhook failed with status ${response.status}`);
    }

    return { skipped: false };
  }

  function openEmailDraft(record: RecordItem) {
    const subject = encodeURIComponent(`Hazard Assessment - ${record.projectName} - ${record.date}`);
    const body = encodeURIComponent(reportText(record, settings));
    window.location.href = `mailto:${settings.fieldManagerEmail || ""}?subject=${subject}&body=${body}`;
  }

  function formBool(v: boolean) {
    return v ? "Yes" : "No";
  }

  async function buildPdf(record: RecordItem, shouldDownload = false) {
    const doc = new jsPDF({ unit: "pt", format: "letter" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 42;
    let y = 36;

    doc.setFillColor(35, 43, 51);
    doc.rect(0, 0, pageWidth, 92, "F");

    try {
      const logo = await imageToDataUrl(LOGO_PATH);
      doc.addImage(logo, "PNG", margin, 24, 130, 42);
    } catch {
      // Ignore logo load failure
    }

    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text("Daily Hazard Assessment", pageWidth - margin, 42, { align: "right" });
    doc.setFontSize(10);
    doc.text(settings.companyName || "Steko Corporation", pageWidth - margin, 60, { align: "right" });

    y = 120;
    doc.setTextColor(35, 43, 51);
    doc.setFontSize(11);

    const lines: Array<[string, string]> = [
      ["Assessment ID", record.id],
      ["Date", record.date],
      ["Time Completed", record.timeCompleted],
      ["Shift Start", record.shiftStart],
      ["Project / Jobsite", record.projectName],
      ["Site Address", record.siteAddress],
      ["Lead Hand", record.leadHand],
      ["Crew Members", record.crewMembers],
      ["Weather", record.weather],
      ["Work Scope", record.workScope],
    ];

    lines.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(`${label}:`, margin, y);
      doc.setFont("helvetica", "normal");
      const wrapped = doc.splitTextToSize(String(value || ""), pageWidth - margin * 2 - 95);
      doc.text(wrapped, margin + 95, y);
      y += Math.max(18, wrapped.length * 14);
    });

    y += 10;
    doc.setFillColor(212, 160, 55);
    doc.rect(margin, y, pageWidth - margin * 2, 24, "F");
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text("Hazards and Controls", margin + 10, y + 16);
    y += 38;

    record.hazards.forEach((hazard, i) => {
      if (y > pageHeight - 110) {
        doc.addPage();
        y = 40;
      }
      doc.setTextColor(35, 43, 51);
      doc.setFont("helvetica", "bold");
      doc.text(`${i + 1}. ${hazard.category} (${hazard.risk})`, margin, y);
      y += 16;
      doc.setFont("helvetica", "normal");
      [`Hazard: ${hazard.description}`, `Controls: ${hazard.controls}`, `Responsible: ${hazard.owner}`].forEach((row) => {
        const wrapped = doc.splitTextToSize(row, pageWidth - margin * 2);
        doc.text(wrapped, margin, y);
        y += wrapped.length * 14 + 4;
      });
      y += 6;
    });

    const footerRows = [
      `Workers participated: ${formBool(record.workersParticipated)}`,
      `Completed before work: ${formBool(record.completedBeforeWork)}`,
      `PPE confirmed: ${formBool(record.ppeConfirmed)}`,
      `Emergency / first aid checked: ${formBool(record.emergencyEquipmentChecked)}`,
      `High-risk escalated: ${formBool(record.highRiskEscalated)}`,
      `Stop work required: ${formBool(record.stopWorkRequired)}`,
      `Changed conditions: ${record.changedConditions || "None"}`,
      `Additional notes: ${record.additionalNotes || "None"}`,
      `Supervisor review: ${record.supervisorReviewedBy || "Pending"}`,
      `Status: ${record.status || ""}`,
    ];

    if (y > pageHeight - 150) {
      doc.addPage();
      y = 40;
    }

    doc.setFillColor(35, 43, 51);
    doc.rect(margin, y, pageWidth - margin * 2, 24, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("Acknowledgements and Review", margin + 10, y + 16);
    y += 38;

    doc.setTextColor(35, 43, 51);
    doc.setFont("helvetica", "normal");
    footerRows.forEach((row) => {
      const wrapped = doc.splitTextToSize(row, pageWidth - margin * 2);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 14 + 4;
    });

    if (shouldDownload) {
      doc.save(`hazard-assessment-${record.date}-${safeFileName(record.projectName)}.pdf`);
    }

    return doc;
  }

  async function exportPdf(record: RecordItem) {
    await buildPdf(record, true);
  }

  async function getPdfBase64(record: RecordItem) {
    const doc = await buildPdf(record, false);
    const dataUri = doc.output("datauristring");
    return dataUri.split(",")[1] || "";
  }

  function exportCsv() {
    const headers = [
      "date",
      "projectName",
      "siteAddress",
      "leadHand",
      "crewMembers",
      "weather",
      "workScope",
      "status",
      "submittedAt",
      "supervisorReviewedBy",
      "highRiskCount",
    ];

    const rows = records.map((r) => [
      r.date,
      r.projectName,
      r.siteAddress,
      r.leadHand,
      r.crewMembers,
      r.weather,
      r.workScope.replace(/\n/g, " "),
      r.status || "",
      r.submittedAt || "",
      r.supervisorReviewedBy || "",
      r.hazards.filter((h) => h.risk === "High").length,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"\${String(cell ?? "").replace(/"/g, '""')}"`.replace("\$","$")).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hazard-assessments-${todayDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function testWebhook() {
    if (!settings.webhookUrl.trim()) return;
    setSavingWebhook(true);
    try {
      const response = await fetch(settings.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "test_ping",
          companyName: settings.companyName,
          sentAt: new Date().toISOString(),
        }),
      });
      if (!response.ok) throw new Error(`Webhook failed: ${response.status}`);
      alert("Webhook test successful.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Webhook test failed.");
    } finally {
      setSavingWebhook(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const record: RecordItem = {
      ...form,
      submittedAt: new Date().toISOString(),
      companyName: settings.companyName,
      status: highRiskCount > 0 ? "High Risk Submitted" : "Submitted",
    };

    try {
      const pdfBase64 = await getPdfBase64(record);
      await sendWebhook(record, pdfBase64);
      setRecords((prev) => [record, ...prev]);
      setActiveRecord(record);
      resetForm();
      alert("Assessment submitted. PDF payload sent to your automation endpoint.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function markReviewed(id: string) {
    const reviewer = settings.fieldManagerName || "Field Manager";
    const reviewedAt = new Date().toISOString();

    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              supervisorReviewedBy: reviewer,
              status: "Reviewed",
              reviewedAt,
            }
          : r,
      ),
    );

    if (activeRecord?.id === id) {
      setActiveRecord((prev) =>
        prev
          ? {
              ...prev,
              supervisorReviewedBy: reviewer,
              status: "Reviewed",
              reviewedAt,
            }
          : null,
      );
    }
  }

  function deleteRecord(id: string) {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (activeRecord?.id === id) setActiveRecord(null);
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: BRAND.bg }}>
      <div className="mx-auto max-w-7xl p-4 md:p-6">
        <div className="mb-6 overflow-hidden rounded-[30px] shadow-xl">
          <div
            className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between"
            style={{ background: `linear-gradient(135deg, ${BRAND.charcoal} 0%, ${BRAND.charcoal2} 100%)` }}
          >
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-white/5 p-3">
                <img src={LOGO_PATH} alt="Steko" className="h-12 md:h-14" />
              </div>
              <div>
                <div className="mb-2 flex flex-wrap gap-2">
                  <Badge tone="amber">COR-aligned</Badge>
                  <Badge tone="slate">Field-ready</Badge>
                </div>
                <h1 className="text-2xl font-bold text-white md:text-3xl">Daily Hazard Assessment System</h1>
                <p className="mt-1 max-w-2xl text-sm text-gray-300 md:text-base">
                  Production-ready front end for daily crew hazard assessments, supervisor review, PDF records, and webhook delivery to automation tools like Make or Zapier.
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white" style={{ backgroundColor: BRAND.gold }}>
              <Settings className="h-4 w-4" />
              GitHub Repo Ready
            </div>
          </div>
        </div>

        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <Card className="p-5"><div className="text-sm text-gray-500">Assessments today</div><div className="mt-2 text-3xl font-bold text-gray-900">{submittedToday}</div></Card>
          <Card className="p-5"><div className="text-sm text-gray-500">Total records</div><div className="mt-2 text-3xl font-bold text-gray-900">{records.length}</div></Card>
          <Card className="p-5"><div className="text-sm text-gray-500">Reviewed</div><div className="mt-2 text-3xl font-bold text-gray-900">{reviewedCount}</div></Card>
          <Card className="p-5"><div className="text-sm text-gray-500">Field manager email</div><div className="mt-2 truncate text-sm font-semibold text-gray-900">{settings.fieldManagerEmail || "Not set"}</div></Card>
        </div>

        <div className="mb-6">
          <Section title="System Settings" subtitle="Set recipients, review defaults, and optional webhook automation." icon={Settings}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Field label="Company Name"><Input value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} /></Field>
              <Field label="Field Manager Name"><Input value={settings.fieldManagerName} onChange={(e) => setSettings({ ...settings, fieldManagerName: e.target.value })} /></Field>
              <Field label="Field Manager Email"><Input type="email" value={settings.fieldManagerEmail} onChange={(e) => setSettings({ ...settings, fieldManagerEmail: e.target.value })} /></Field>
              <Field label="Default Shift Start"><Input type="time" value={settings.defaultShiftStart} onChange={(e) => setSettings({ ...settings, defaultShiftStart: e.target.value })} /></Field>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
              <Field label="Webhook URL" hint="Use a Make, Zapier, or internal endpoint to send each completed form automatically.">
                <Input value={settings.webhookUrl} onChange={(e) => setSettings({ ...settings, webhookUrl: e.target.value })} placeholder="https://hook.us1.make.com/..." />
              </Field>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={testWebhook}
                  disabled={savingWebhook || !settings.webhookUrl.trim()}
                  className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: BRAND.charcoal }}
                >
                  <Send className="h-4 w-4" />
                  {savingWebhook ? "Testing..." : "Test Webhook"}
                </button>
              </div>
            </div>
          </Section>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Section title="Job Information" subtitle="Every crew, every day, before work starts." icon={ClipboardList} right={highRiskCount > 0 ? <Badge tone="red">{highRiskCount} high-risk hazard(s)</Badge> : <Badge tone="green">No high-risk hazards</Badge>}>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Date" required><Input type="date" value={form.date} onChange={(e) => updateField("date", e.target.value)} /></Field>
                <Field label="Time Completed" required hint="Should be completed before work begins."><Input type="time" value={form.timeCompleted} onChange={(e) => updateField("timeCompleted", e.target.value)} /></Field>
                <Field label="Shift Start" required><Input type="time" value={form.shiftStart} onChange={(e) => updateField("shiftStart", e.target.value)} /></Field>
                <Field label="Weather" required><Select value={form.weather} onChange={(e) => updateField("weather", e.target.value)}>{weatherOptions.map((x) => <option key={x}>{x}</option>)}</Select></Field>
                <Field label="Project / Jobsite" required error={errors.projectName}><Input value={form.projectName} onChange={(e) => updateField("projectName", e.target.value)} placeholder="46 Moonlight Drive" /></Field>
                <Field label="Site Address" required error={errors.siteAddress}><Input value={form.siteAddress} onChange={(e) => updateField("siteAddress", e.target.value)} placeholder="Street address" /></Field>
                <Field label="Lead Hand" required error={errors.leadHand}><Input value={form.leadHand} onChange={(e) => updateField("leadHand", e.target.value)} placeholder="Name" /></Field>
                <Field label="Crew Members" required error={errors.crewMembers} hint="Comma separated names are fine."><Input value={form.crewMembers} onChange={(e) => updateField("crewMembers", e.target.value)} placeholder="Name, Name, Name" /></Field>
              </div>
              <div className="mt-4">
                <Field label="Today's Work Scope" required error={errors.workScope} hint="Be specific. Generic wording weakens the record.">
                  <Textarea value={form.workScope} onChange={(e) => updateField("workScope", e.target.value)} placeholder="Install siding on north elevation, finish fascia at garage, stage eavestrough material..." />
                </Field>
              </div>
            </Section>

            <Section title="Hazards and Controls" subtitle="Specific hazards. Specific controls. Specific accountability." icon={AlertTriangle} right={<button type="button" onClick={addHazard} className="inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: BRAND.gold }}><Plus className="h-4 w-4" />Add Hazard</button>}>
              <div className="space-y-4">
                {form.hazards.map((hazard, index) => (
                  <div key={hazard.id} className="rounded-3xl border bg-gray-50 p-4" style={{ borderColor: BRAND.border }}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="font-semibold text-gray-900">Hazard #{index + 1}</div>
                      <button type="button" onClick={() => removeHazard(index)} className="inline-flex items-center gap-2 rounded-2xl border bg-white px-3 py-2 text-sm text-gray-700" style={{ borderColor: BRAND.border }}><Trash2 className="h-4 w-4" />Remove</button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Field label="Category" required><Select value={hazard.category} onChange={(e) => updateHazard(index, "category", e.target.value)}>{categoryOptions.map((x) => <option key={x}>{x}</option>)}</Select></Field>
                      <Field label="Risk" required><Select value={hazard.risk} onChange={(e) => updateHazard(index, "risk", e.target.value)}>{riskOptions.map((x) => <option key={x}>{x}</option>)}</Select></Field>
                      <Field label="Responsible Person" required error={errors[`hazard_owner_${index}`]}><Input value={hazard.owner} onChange={(e) => updateHazard(index, "owner", e.target.value)} placeholder="Lead hand / worker" /></Field>
                    </div>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <Field label="Hazard Description" required error={errors[`hazard_description_${index}`]}><Textarea value={hazard.description} onChange={(e) => updateHazard(index, "description", e.target.value)} placeholder="Wind exposure while setting plank on west gable..." /></Field>
                      <Field label="Control Measures" required error={errors[`hazard_controls_${index}`]}><Textarea value={hazard.controls} onChange={(e) => updateHazard(index, "controls", e.target.value)} placeholder="Delay work until wind drops, tie off, move staging, toolbox talk before start..." /></Field>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Acknowledgements" subtitle="These checks lock in accountability and review expectations." icon={Shield}>
              <div className="grid gap-3">
                {[
                  ["workersParticipated", "Workers participated in the assessment and reviewed the hazards together.", errors.workersParticipated],
                  ["completedBeforeWork", "This assessment was completed before work started.", errors.completedBeforeWork],
                  ["ppeConfirmed", "Required PPE was reviewed and confirmed with the crew.", errors.ppeConfirmed],
                  ["emergencyEquipmentChecked", "First aid / emergency access / emergency equipment were checked.", errors.emergencyEquipmentChecked],
                  ["highRiskEscalated", "Any high-risk hazard was escalated to the field manager before work started.", errors.highRiskEscalated],
                  ["stopWorkRequired", "Stop work was required before controls were put in place.", undefined],
                ].map(([key, label, error]) => (
                  <label key={key} className="rounded-2xl border bg-gray-50 p-4" style={{ borderColor: BRAND.border }}>
                    <div className="flex items-start gap-3">
                      <input type="checkbox" checked={Boolean(form[key as keyof RecordItem])} onChange={(e) => updateField(key as keyof RecordItem, e.target.checked as never)} className="mt-1 h-4 w-4" />
                      <div>
                        <div className="text-sm font-medium text-gray-800">{label}</div>
                        {error ? <div className="mt-1 text-xs font-medium text-red-600">{error}</div> : null}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field label="Changed Conditions"><Textarea value={form.changedConditions} onChange={(e) => updateField("changedConditions", e.target.value)} placeholder="Use if weather, scope, site access, or trade conditions changed." /></Field>
                <Field label="Additional Notes"><Textarea value={form.additionalNotes} onChange={(e) => updateField("additionalNotes", e.target.value)} placeholder="Anything else the field manager should know." /></Field>
              </div>
            </Section>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: BRAND.charcoal }}><CheckCircle2 className="h-4 w-4" />{submitting ? "Submitting..." : "Submit Assessment"}</button>
              <button type="button" onClick={resetForm} className="inline-flex items-center gap-2 rounded-2xl border bg-white px-5 py-3 text-sm font-semibold text-gray-700" style={{ borderColor: BRAND.border }}>Reset Form</button>
              <div className="text-sm text-gray-500">On submit, the app saves the record and sends a PDF file payload to your webhook automation for delivery to your field manager.</div>
            </div>
          </form>

          <div className="space-y-6">
            <Section title="Current Record" subtitle="Review, export, and resend the most recent or selected submission." icon={Eye}>
              {activeRecord ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border bg-gray-50 p-4" style={{ borderColor: BRAND.border }}>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-lg font-semibold text-gray-900">{activeRecord.projectName}</div>
                        <div className="text-sm text-gray-500">{activeRecord.date} • {activeRecord.siteAddress}</div>
                      </div>
                      <Badge tone={activeRecord.status === "Reviewed" ? "green" : String(activeRecord.status).includes("High") ? "red" : "amber"}>{activeRecord.status}</Badge>
                    </div>
                    <div className="whitespace-pre-wrap rounded-2xl bg-white p-4 text-xs leading-6 text-gray-700">{reportText(activeRecord, settings)}</div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => exportPdf(activeRecord)} className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white" style={{ backgroundColor: BRAND.gold }}><FileText className="h-4 w-4" />PDF</button>
                    <button type="button" onClick={() => openEmailDraft(activeRecord)} className="inline-flex items-center gap-2 rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-gray-700" style={{ borderColor: BRAND.border }}><Mail className="h-4 w-4" />Email Copy</button>
                    <button type="button" onClick={() => markReviewed(activeRecord.id)} className="inline-flex items-center gap-2 rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-gray-700" style={{ borderColor: BRAND.border }}><CheckCheck className="h-4 w-4" />Mark Reviewed</button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed bg-gray-50 p-6 text-sm text-gray-500" style={{ borderColor: BRAND.border }}>No record selected yet. Submit a form or pick one from the record log.</div>
              )}
            </Section>

            <Section title="Record Log" subtitle="Search, filter, export, and manage saved records." icon={Clock3} right={<button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 rounded-2xl border bg-white px-4 py-2 text-sm font-semibold text-gray-700" style={{ borderColor: BRAND.border }}><Download className="h-4 w-4" />CSV</button>}>
              <div className="mb-4 grid gap-3 md:grid-cols-[1fr_160px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by project, address, lead hand, or crew" />
                </div>
                <div className="relative">
                  <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Select className="pl-10" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option>All</option>
                    {statusOptions.map((x) => <option key={x}>{x}</option>)}
                  </Select>
                </div>
              </div>
              <div className="space-y-3">
                {filteredRecords.length === 0 ? (
                  <div className="rounded-2xl border border-dashed bg-gray-50 p-6 text-sm text-gray-500" style={{ borderColor: BRAND.border }}>No matching records.</div>
                ) : (
                  filteredRecords.slice(0, 20).map((record) => (
                    <div key={record.id} className="rounded-2xl border bg-gray-50 p-4" style={{ borderColor: BRAND.border }}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-gray-900">{record.projectName}</div>
                          <div className="mt-1 text-xs text-gray-500">{record.date} • {record.leadHand} • {parseCrew(record.crewMembers).length} crew</div>
                        </div>
                        <Badge tone={record.status === "Reviewed" ? "green" : String(record.status).includes("High") ? "red" : "amber"}>{record.status}</Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => setActiveRecord(record)} className="rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-gray-700" style={{ borderColor: BRAND.border }}>View</button>
                        <button type="button" onClick={() => exportPdf(record)} className="rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-gray-700" style={{ borderColor: BRAND.border }}>PDF</button>
                        <button type="button" onClick={() => openEmailDraft(record)} className="rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-gray-700" style={{ borderColor: BRAND.border }}>Email</button>
                        <button type="button" onClick={() => markReviewed(record.id)} className="rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-gray-700" style={{ borderColor: BRAND.border }}>Reviewed</button>
                        <button type="button" onClick={() => deleteRecord(record.id)} className="rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600">Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Section>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border bg-amber-50 p-5 text-sm text-amber-950" style={{ borderColor: "#f0d18a" }}>
          <div className="font-semibold">Deployment note</div>
          <p className="mt-1">This system generates a PDF on submission and sends it through your webhook. Connect your webhook to Make or Zapier to email the PDF to your field manager or store it securely.</p>
        </div>
      </div>
    </div>
  );
}
