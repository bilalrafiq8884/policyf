export const POLICY_FIELDS = [
  "clientName",
  "policyNumber",
  "plan",
  "premium",
  "mode",
  "dueDate",
  "phoneNumber",
  "address",
  "status",
];

const EXPORT_HEADERS = {
  clientName: "Client Name",
  policyNumber: "Policy Number",
  plan: "Plan",
  premium: "Premium",
  mode: "Mode",
  dueDate: "Due Date",
  phoneNumber: "Phone Number",
  address: "Address",
  status: "Status",
};

const HEADER_LOOKUP = {
  clientname: "clientName",
  name: "clientName",
  customername: "clientName",
  policynumber: "policyNumber",
  policyno: "policyNumber",
  policynum: "policyNumber",
  plan: "plan",
  planname: "plan",
  premium: "premium",
  premiumamount: "premium",
  mode: "mode",
  premiummode: "mode",
  paymentmode: "mode",
  duedate: "dueDate",
  nextduedate: "dueDate",
  phonenumber: "phoneNumber",
  phone: "phoneNumber",
  mobile: "phoneNumber",
  mobilenumber: "phoneNumber",
  address: "address",
  status: "status",
  paymentstatus: "status",
};

const cleanHeader = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const toText = (value) => String(value ?? "").trim();

const toPremium = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const parsed = Number(String(value ?? "").replace(/[₹,\s]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const toMode = (value) => {
  const normalized = toText(value).toLowerCase().replace(/[\s_-]/g, "");
  if (normalized === "monthly" || normalized === "month") return "Monthly";
  if (normalized === "quarterly" || normalized === "quarter") return "Quarterly";
  if (
    normalized === "halfyearly" ||
    normalized === "halfyear" ||
    normalized === "halfannual"
  ) {
    return "Half-Yearly";
  }
  if (normalized === "yearly" || normalized === "annual" || normalized === "annually") {
    return "Yearly";
  }
  return toText(value) || "Monthly";
};

const toStatus = (value) =>
  toText(value).toLowerCase() === "paid" ? "Paid" : "Unpaid";

const toDateInput = (value, XLSX) => {
  if (!value) return "";

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
    }
  }

  const text = toText(value);
  const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
  }

  const indianMatch = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (indianMatch) {
    return `${indianMatch[3]}-${indianMatch[2].padStart(2, "0")}-${indianMatch[1].padStart(2, "0")}`;
  }

  const parsedDate = new Date(text);
  return Number.isNaN(parsedDate.getTime()) ? "" : parsedDate.toISOString().slice(0, 10);
};

const rowToPolicy = (row, index, XLSX) => {
  const normalizedRow = {};
  Object.entries(row).forEach(([key, value]) => {
    const field = HEADER_LOOKUP[cleanHeader(key)];
    if (field) normalizedRow[field] = value;
  });

  return {
    id: globalThis.crypto?.randomUUID?.() ?? `policy-${Date.now()}-${index}`,
    clientName: toText(normalizedRow.clientName),
    policyNumber: toText(normalizedRow.policyNumber),
    plan: toText(normalizedRow.plan),
    premium: toPremium(normalizedRow.premium),
    mode: toMode(normalizedRow.mode),
    dueDate: toDateInput(normalizedRow.dueDate, XLSX),
    phoneNumber: toText(normalizedRow.phoneNumber),
    address: toText(normalizedRow.address),
    status: toStatus(normalizedRow.status),
  };
};

export async function readPolicyWorkbook(file) {
  const XLSX = await import("xlsx");
  const bytes = await file.arrayBuffer();
  const workbook = XLSX.read(bytes, { type: "array", cellDates: true });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error("This workbook does not contain a worksheet.");
  }

  const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
    defval: "",
    raw: false,
  });

  const policies = rawRows
    .map((row, index) => rowToPolicy(row, index, XLSX))
    .filter((policy) => policy.clientName || policy.policyNumber);

  if (!policies.length) {
    throw new Error("No policy rows were found. Check the column names and try again.");
  }

  return policies;
}

export async function exportPolicyWorkbook(policies) {
  const XLSX = await import("xlsx");
  const rows = policies.map((policy) =>
    Object.fromEntries(
      POLICY_FIELDS.map((field) => [
        EXPORT_HEADERS[field],
        field === "premium" ? Number(policy[field]) || 0 : policy[field],
      ]),
    ),
  );

  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: POLICY_FIELDS.map((field) => EXPORT_HEADERS[field]),
  });
  worksheet["!cols"] = [
    { wch: 24 },
    { wch: 18 },
    { wch: 20 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 38 },
    { wch: 12 },
  ];
  worksheet["!autofilter"] = { ref: worksheet["!ref"] };

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Policies");
  XLSX.writeFile(workbook, `LIC_Policies_${new Date().toISOString().slice(0, 10)}.xlsx`, {
    compression: true,
  });
}
