import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Download,
  FileCheck2,
  FileSpreadsheet,
  LayoutDashboard,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  TableProperties,
  Trash2,
  Upload,
  WalletCards,
  X,
} from "lucide-react";
import { exportPolicyWorkbook, readPolicyWorkbook } from "./excel.js";

const EMPTY_FORM = {
  clientName: "",
  policyNumber: "",
  plan: "",
  premium: "",
  mode: "Monthly",
  dueDate: "",
  phoneNumber: "",
  address: "",
  status: "Unpaid",
};

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "upload", label: "Upload Excel", icon: Upload },
  { id: "policies", label: "Policies", icon: TableProperties },
];

const MODES = ["Monthly", "Quarterly", "Half-Yearly", "Yearly"];

const COLUMNS = [
  { key: "clientName", label: "Client Name" },
  { key: "policyNumber", label: "Policy Number" },
  { key: "plan", label: "Plan" },
  { key: "premium", label: "Premium" },
  { key: "mode", label: "Mode" },
  { key: "dueDate", label: "Due Date" },
  { key: "phoneNumber", label: "Phone Number" },
  { key: "address", label: "Address" },
  { key: "status", label: "Status" },
];

const PAGE_SIZE = 25;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `policy-${Date.now()}-${Math.random()}`;

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : dateFormatter.format(parsed);
};

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-11 place-items-center rounded-xl bg-[#0756a0] text-sm font-black tracking-tight text-white shadow-sm ring-4 ring-[#0756a0]/10">
        LIC
      </div>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0756a0]">
          Personal workspace
        </p>
        <p className="text-base font-bold text-slate-900">Policy Tracker</p>
      </div>
    </div>
  );
}

function PrimaryButton({ children, className = "", ...props }) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0756a0] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#064985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0756a0]/20 disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="flex flex-col gap-5 border-b border-slate-200/80 pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#0756a0]">
          {eyebrow}
        </p>
        <h1 className="text-3xl font-black tracking-[-0.035em] text-slate-950 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, tone = "blue" }) {
  const tones = {
    blue: "bg-[#0756a0] text-white",
    yellow: "bg-[#ffcf2f] text-[#172033]",
    white: "bg-white text-slate-900",
  };

  return (
    <div
      className={`group relative min-h-36 overflow-hidden rounded-2xl border border-slate-200/70 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] ${tones[tone]}`}
    >
      <div
        className={`absolute -right-8 -top-10 size-28 rounded-full ${
          tone === "blue" ? "bg-white/8" : "bg-[#0756a0]/5"
        }`}
      />
      <div className="relative flex h-full flex-col justify-between gap-5">
        <div
          className={`grid size-10 place-items-center rounded-xl ${
            tone === "blue" ? "bg-white/15" : "bg-[#0756a0]/10 text-[#0756a0]"
          }`}
        >
          <Icon size={19} strokeWidth={2.2} />
        </div>
        <div>
          <p className="text-3xl font-black tracking-tight">{value}</p>
          <p
            className={`mt-1 text-sm font-semibold ${
              tone === "blue" ? "text-blue-100" : "text-slate-500"
            }`}
          >
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ policies, onAdd, onUpload }) {
  const counts = useMemo(
    () => ({
      total: policies.length,
      paid: policies.filter((policy) => policy.status === "Paid").length,
      unpaid: policies.filter((policy) => policy.status === "Unpaid").length,
      monthly: policies.filter((policy) => policy.mode === "Monthly").length,
      quarterly: policies.filter((policy) => policy.mode === "Quarterly").length,
      halfYearly: policies.filter((policy) => policy.mode === "Half-Yearly").length,
      yearly: policies.filter((policy) => policy.mode === "Yearly").length,
    }),
    [policies],
  );

  const cards = [
    { label: "Total Policies", value: counts.total, icon: WalletCards, tone: "blue" },
    { label: "Paid Policies", value: counts.paid, icon: CheckCircle2, tone: "yellow" },
    { label: "Unpaid Policies", value: counts.unpaid, icon: Clock3, tone: "white" },
    { label: "Monthly Policies", value: counts.monthly, icon: CalendarDays, tone: "white" },
    {
      label: "Quarterly Policies",
      value: counts.quarterly,
      icon: CircleDollarSign,
      tone: "white",
    },
    {
      label: "Half-Yearly Policies",
      value: counts.halfYearly,
      icon: FileCheck2,
      tone: "white",
    },
    { label: "Yearly Policies", value: counts.yearly, icon: ShieldCheck, tone: "white" },
  ];

  return (
    <section>
      <PageHeading
        eyebrow="Overview"
        title="Your policy dashboard"
        description="A clear snapshot of every LIC policy currently loaded in this browser."
        actions={
          <>
            <button
              onClick={onUpload}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition hover:border-[#0756a0]/30 hover:text-[#0756a0]"
            >
              <Upload size={17} />
              Upload Excel
            </button>
            <PrimaryButton onClick={onAdd}>
              <Plus size={18} />
              Add Policy
            </PrimaryButton>
          </>
        }
      />

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card, index) => (
          <StatCard key={card.label} {...card} className={index === 0 ? "lg:col-span-1" : ""} />
        ))}
      </div>

      <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-[#0756a0]/10 bg-[#eaf4ff] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-white text-[#0756a0] shadow-sm">
            <ShieldCheck size={19} />
          </div>
          <div>
            <p className="font-bold text-slate-900">Private by design</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Your workbook stays on this device. Nothing is uploaded to a server.
            </p>
          </div>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0756a0] shadow-sm">
          Offline • In-memory only
        </span>
      </div>
    </section>
  );
}

function UploadExcel({ policies, onImported, onGoToPolicies }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const loadFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setMessage({ type: "error", text: "Please choose an Excel .xlsx file." });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const imported = await readPolicyWorkbook(file);
      onImported(imported, file.name);
      setMessage({
        type: "success",
        text: `${imported.length} ${imported.length === 1 ? "policy" : "policies"} loaded from ${file.name}.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "The workbook could not be read.",
      });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <section>
      <PageHeading
        eyebrow="Local workbook"
        title="Upload your Excel file"
        description="Choose an .xlsx workbook. The first worksheet will be converted into policy records."
      />

      <div className="mx-auto mt-8 max-w-3xl">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(event) => loadFile(event.target.files?.[0])}
        />
        <button
          type="button"
          aria-label="Choose or drop an Excel file"
          onClick={() => inputRef.current?.click()}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            event.preventDefault();
            if (event.currentTarget === event.target) setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            loadFile(event.dataTransfer.files?.[0]);
          }}
          disabled={busy}
          className={`group flex min-h-80 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 text-center transition ${
            dragging
              ? "border-[#0756a0] bg-[#eaf4ff]"
              : "border-slate-300 bg-white hover:border-[#0756a0]/60 hover:bg-[#f8fbff]"
          }`}
        >
          <span className="grid size-16 place-items-center rounded-2xl bg-[#0756a0] text-white shadow-lg shadow-[#0756a0]/20 transition group-hover:-translate-y-1">
            <FileSpreadsheet size={30} />
          </span>
          <span className="mt-6 text-xl font-black text-slate-900">
            {busy ? "Reading your workbook…" : "Drop your Excel file here"}
          </span>
          <span className="mt-2 text-sm text-slate-500">or click anywhere to browse</span>
          <span className="mt-5 rounded-full bg-[#ffcf2f] px-4 py-2 text-xs font-black text-[#172033]">
            .XLSX ONLY
          </span>
        </button>

        {message && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 text-sm ${
              message.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
            ) : (
              <X className="mt-0.5 shrink-0" size={18} />
            )}
            <div className="flex-1">
              <p className="font-semibold">{message.text}</p>
              {message.type === "success" && (
                <button
                  onClick={onGoToPolicies}
                  className="mt-2 font-bold text-[#0756a0] underline decoration-[#0756a0]/30 underline-offset-4"
                >
                  View policies
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            ["1", "Use the first worksheet"],
            ["2", "Match standard columns"],
            ["3", "Replace current data"],
          ].map(([number, text]) => (
            <div
              key={number}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#eaf4ff] text-xs font-black text-[#0756a0]">
                {number}
              </span>
              <span className="text-xs font-semibold text-slate-600">{text}</span>
            </div>
          ))}
        </div>

        {policies.length > 0 && (
          <p className="mt-4 text-center text-xs leading-5 text-slate-500">
            You currently have {policies.length} records in memory. Uploading another workbook
            will replace them.
          </p>
        )}
      </div>
    </section>
  );
}

function FilterButton({ active, children, ...props }) {
  return (
    <button
      className={`min-h-9 rounded-lg px-3 text-xs font-bold transition ${
        active
          ? "bg-[#0756a0] text-white shadow-sm"
          : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:text-[#0756a0]"
      }`}
      {...props}
    >
      {children}
    </button>
  );
}

function StatusBadge({ status }) {
  const paid = status === "Paid";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
        paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
      }`}
    >
      <span className={`size-1.5 rounded-full ${paid ? "bg-emerald-500" : "bg-amber-500"}`} />
      {status}
    </span>
  );
}

function PolicyTable({
  policies,
  onAdd,
  onEdit,
  onDelete,
  onExport,
  onUpload,
}) {
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sort, setSort] = useState({ key: "clientName", direction: "asc" });
  const [page, setPage] = useState(1);

  const filteredPolicies = useMemo(() => {
    const search = query.trim().toLowerCase();
    const filtered = policies.filter((policy) => {
      const matchesSearch =
        !search ||
        [policy.clientName, policy.policyNumber, policy.phoneNumber].some((value) =>
          String(value).toLowerCase().includes(search),
        );
      const matchesMode = modeFilter === "All" || policy.mode === modeFilter;
      const matchesStatus = statusFilter === "All" || policy.status === statusFilter;
      return matchesSearch && matchesMode && matchesStatus;
    });

    return filtered.sort((a, b) => {
      let left = a[sort.key];
      let right = b[sort.key];
      if (sort.key === "premium") {
        left = Number(left) || 0;
        right = Number(right) || 0;
      } else {
        left = String(left ?? "").toLowerCase();
        right = String(right ?? "").toLowerCase();
      }
      if (left < right) return sort.direction === "asc" ? -1 : 1;
      if (left > right) return sort.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [modeFilter, policies, query, sort, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, modeFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredPolicies.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageRows = filteredPolicies.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const start = filteredPolicies.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(safePage * PAGE_SIZE, filteredPolicies.length);

  const changeSort = (key) => {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <section>
      <PageHeading
        eyebrow="Policy register"
        title="All policies"
        description="Search, filter and manage the records currently loaded from your workbook."
        actions={
          <>
            <button
              onClick={onExport}
              disabled={!policies.length}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition hover:border-[#0756a0]/30 hover:text-[#0756a0] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download size={17} />
              Export Excel
            </button>
            <PrimaryButton onClick={onAdd}>
              <Plus size={18} />
              Add Policy
            </PrimaryButton>
          </>
        }
      />

      <div className="mt-7 rounded-2xl border border-slate-200 bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <label className="relative block w-full xl:max-w-md">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <span className="sr-only">Search policies</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, policy number or phone"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#0756a0] focus:bg-white focus:ring-4 focus:ring-[#0756a0]/10"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                Mode
              </span>
              {["All", ...MODES].map((mode) => (
                <FilterButton
                  key={mode}
                  active={modeFilter === mode}
                  onClick={() => setModeFilter(mode)}
                >
                  {mode}
                </FilterButton>
              ))}
              <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
              {["All", "Paid", "Unpaid"].map((status) => (
                <FilterButton
                  key={status}
                  active={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "All" ? "Any status" : status}
                </FilterButton>
              ))}
            </div>
          </div>
        </div>

        {policies.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-[#eaf4ff] text-[#0756a0]">
              <FileSpreadsheet size={27} />
            </div>
            <h2 className="mt-4 text-lg font-black text-slate-900">No policies yet</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Upload an Excel workbook or add your first policy manually.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                onClick={onUpload}
                className="min-h-10 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700"
              >
                Upload Excel
              </button>
              <PrimaryButton onClick={onAdd} className="min-h-10">
                <Plus size={17} />
                Add Policy
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] border-collapse">
                <thead>
                  <tr className="bg-slate-50/80">
                    {COLUMNS.map((column) => (
                      <th
                        key={column.key}
                        scope="col"
                        className="border-b border-slate-200 px-4 py-3 text-left"
                      >
                        <button
                          onClick={() => changeSort(column.key)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.09em] text-slate-500 transition hover:text-[#0756a0]"
                        >
                          {column.label}
                          <ArrowDownUp
                            size={13}
                            className={
                              sort.key === column.key ? "text-[#0756a0]" : "text-slate-300"
                            }
                          />
                        </button>
                      </th>
                    ))}
                    <th
                      scope="col"
                      className="sticky right-0 border-b border-slate-200 bg-slate-50 px-4 py-3 text-right text-[11px] font-black uppercase tracking-[0.09em] text-slate-500"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((policy) => (
                    <tr
                      key={policy.id}
                      className="group border-b border-slate-100 transition last:border-0 hover:bg-[#f8fbff]"
                    >
                      <td className="px-4 py-4 text-sm font-bold text-slate-900">
                        {policy.clientName || "—"}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-[#0756a0]">
                        {policy.policyNumber || "—"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {policy.plan || "—"}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                        {currencyFormatter.format(Number(policy.premium) || 0)}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">{policy.mode}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                        {formatDate(policy.dueDate)}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {policy.phoneNumber || "—"}
                      </td>
                      <td className="max-w-[260px] truncate px-4 py-4 text-sm text-slate-600">
                        {policy.address || "—"}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={policy.status} />
                      </td>
                      <td className="sticky right-0 bg-white px-4 py-4 transition group-hover:bg-[#f8fbff]">
                        <div className="flex justify-end gap-1">
                          <button
                            aria-label={`Edit ${policy.clientName || policy.policyNumber}`}
                            title="Edit policy"
                            onClick={() => onEdit(policy)}
                            className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-[#eaf4ff] hover:text-[#0756a0]"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            aria-label={`Delete ${policy.clientName || policy.policyNumber}`}
                            title="Delete policy"
                            onClick={() => onDelete(policy)}
                            className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredPolicies.length === 0 && (
              <div className="px-6 py-14 text-center">
                <Search className="mx-auto text-slate-300" size={28} />
                <p className="mt-3 font-bold text-slate-700">No matching policies</p>
                <p className="mt-1 text-sm text-slate-500">Try a different search or filter.</p>
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs font-semibold text-slate-500">
                Showing <span className="text-slate-800">{start}–{end}</span> of{" "}
                <span className="text-slate-800">{filteredPolicies.length}</span> policies
              </p>
              <div className="flex items-center gap-2">
                <button
                  aria-label="Previous page"
                  disabled={safePage === 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-[#0756a0]/30 hover:text-[#0756a0] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft size={17} />
                </button>
                <span className="min-w-20 text-center text-xs font-bold text-slate-600">
                  Page {safePage} of {pageCount}
                </span>
                <button
                  aria-label="Next page"
                  disabled={safePage === pageCount}
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-[#0756a0]/30 hover:text-[#0756a0] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Field({ label, error, children, wide = false }) {
  return (
    <label className={wide ? "sm:col-span-2" : ""}>
      <span className="mb-1.5 block text-xs font-bold text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-xs font-semibold text-red-600">{error}</span>}
    </label>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#0756a0] focus:ring-4 focus:ring-[#0756a0]/10";

function PolicyModal({ mode, policy, policies, onClose, onSave }) {
  const [form, setForm] = useState(policy ? { ...policy } : EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: "" }));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.clientName.trim()) nextErrors.clientName = "Client name is required.";
    if (!form.policyNumber.trim()) {
      nextErrors.policyNumber = "Policy number is required.";
    } else {
      const duplicate = policies.some(
        (item) =>
          item.id !== policy?.id &&
          item.policyNumber.trim().toLowerCase() === form.policyNumber.trim().toLowerCase(),
      );
      if (duplicate) nextErrors.policyNumber = "This policy number already exists.";
    }
    if (form.premium === "" || Number(form.premium) < 0) {
      nextErrors.premium = "Enter a valid premium.";
    }
    if (!form.dueDate) nextErrors.dueDate = "Due date is required.";

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      ...form,
      id: policy?.id ?? newId(),
      clientName: form.clientName.trim(),
      policyNumber: form.policyNumber.trim(),
      plan: form.plan.trim(),
      premium: Number(form.premium) || 0,
      phoneNumber: form.phoneNumber.trim(),
      address: form.address.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-form-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[94vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0756a0]">
              {mode === "edit" ? "Update record" : "New record"}
            </p>
            <h2 id="policy-form-title" className="mt-1 text-2xl font-black text-slate-950">
              {mode === "edit" ? "Edit policy" : "Add policy"}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close form"
            className="grid size-10 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="grid gap-4 px-5 py-6 sm:grid-cols-2 sm:px-7">
          <Field label="Client Name *" error={errors.clientName}>
            <input
              autoFocus
              value={form.clientName}
              onChange={(event) => update("clientName", event.target.value)}
              className={inputClass}
              placeholder="e.g. Anil Sharma"
            />
          </Field>
          <Field label="Policy Number *" error={errors.policyNumber}>
            <input
              value={form.policyNumber}
              onChange={(event) => update("policyNumber", event.target.value)}
              className={inputClass}
              placeholder="e.g. 123456789"
            />
          </Field>
          <Field label="Plan">
            <input
              value={form.plan}
              onChange={(event) => update("plan", event.target.value)}
              className={inputClass}
              placeholder="e.g. Jeevan Anand"
            />
          </Field>
          <Field label="Premium *" error={errors.premium}>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.premium}
              onChange={(event) => update("premium", event.target.value)}
              className={inputClass}
              placeholder="₹ 0"
            />
          </Field>
          <Field label="Mode">
            <select
              value={form.mode}
              onChange={(event) => update("mode", event.target.value)}
              className={inputClass}
            >
              {MODES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
          <Field label="Due Date *" error={errors.dueDate}>
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) => update("dueDate", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Phone Number">
            <input
              type="tel"
              value={form.phoneNumber}
              onChange={(event) => update("phoneNumber", event.target.value)}
              className={inputClass}
              placeholder="e.g. 98765 43210"
            />
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(event) => update("status", event.target.value)}
              className={inputClass}
            >
              <option>Unpaid</option>
              <option>Paid</option>
            </select>
          </Field>
          <Field label="Address" wide>
            <textarea
              rows="3"
              value={form.address}
              onChange={(event) => update("address", event.target.value)}
              className={`${inputClass} h-auto resize-y py-3`}
              placeholder="Full postal address"
            />
          </Field>

          <div className="mt-2 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:col-span-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <PrimaryButton type="submit" className="px-6">
              <Check size={18} />
              {mode === "edit" ? "Save Changes" : "Add Policy"}
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteDialog({ policy, onClose, onConfirm }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-5 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600">
          <Trash2 size={22} />
        </div>
        <h2 id="delete-title" className="mt-5 text-2xl font-black text-slate-950">
          Delete this policy?
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          <span className="font-bold text-slate-700">
            {policy.clientName || policy.policyNumber}
          </span>{" "}
          will be removed from the current records. Export your workbook to save this change.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-600"
          >
            Keep Policy
          </button>
          <button
            onClick={onConfirm}
            className="min-h-11 rounded-xl bg-red-600 px-5 text-sm font-bold text-white transition hover:bg-red-700"
          >
            Delete Policy
          </button>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-emerald-500">
        <Check size={15} strokeWidth={3} />
      </span>
      {message}
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [policies, setPolicies] = useState([]);
  const [fileName, setFileName] = useState("");
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!modal && !deleteTarget) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setModal(null);
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteTarget, modal]);

  const savePolicy = (policy) => {
    setPolicies((current) => {
      const exists = current.some((item) => item.id === policy.id);
      return exists
        ? current.map((item) => (item.id === policy.id ? policy : item))
        : [policy, ...current];
    });
    setModal(null);
    setToast(modal?.mode === "edit" ? "Policy updated." : "Policy added.");
  };

  const importPolicies = (imported, name) => {
    setPolicies(imported);
    setFileName(name);
    setToast("Excel workbook loaded.");
  };

  const deletePolicy = () => {
    if (!deleteTarget) return;
    setPolicies((current) => current.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
    setToast("Policy deleted.");
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Brand />

          <nav
            aria-label="Primary navigation"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 sm:order-none sm:w-auto"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActivePage(id)}
                className={`inline-flex min-h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-bold transition sm:flex-none ${
                  activePage === id
                    ? "bg-white text-[#0756a0] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => exportPolicyWorkbook(policies)}
            disabled={!policies.length}
            className="hidden min-h-10 items-center gap-2 rounded-xl bg-[#ffcf2f] px-4 text-xs font-black text-[#172033] transition hover:bg-[#f8c719] disabled:cursor-not-allowed disabled:opacity-45 lg:inline-flex"
          >
            <Download size={16} />
            Export Updated Excel
          </button>
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-136px)] max-w-[1480px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {fileName && (
          <div className="mb-5 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <FileCheck2 size={15} className="text-emerald-600" />
            Loaded: <span className="max-w-[260px] truncate text-slate-700">{fileName}</span>
          </div>
        )}

        {activePage === "dashboard" && (
          <Dashboard
            policies={policies}
            onAdd={() => setModal({ mode: "add" })}
            onUpload={() => setActivePage("upload")}
          />
        )}
        {activePage === "upload" && (
          <UploadExcel
            policies={policies}
            onImported={importPolicies}
            onGoToPolicies={() => setActivePage("policies")}
          />
        )}
        {activePage === "policies" && (
          <PolicyTable
            policies={policies}
            onAdd={() => setModal({ mode: "add" })}
            onEdit={(policy) => setModal({ mode: "edit", policy })}
            onDelete={setDeleteTarget}
            onExport={() => exportPolicyWorkbook(policies)}
            onUpload={() => setActivePage("upload")}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1480px] flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="font-semibold text-slate-500">LIC Policy Tracker</p>
          <p>No server • No account • Your data stays on this device</p>
        </div>
      </footer>

      {modal && (
        <PolicyModal
          mode={modal.mode}
          policy={modal.policy}
          policies={policies}
          onClose={() => setModal(null)}
          onSave={savePolicy}
        />
      )}
      {deleteTarget && (
        <DeleteDialog
          policy={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={deletePolicy}
        />
      )}
      <Toast message={toast} />
    </div>
  );
}
