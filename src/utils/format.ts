export const rupees = (n?: number | null) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const shortDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** WhatsApp link for an Indian number saved in any form, or null if it isn't one */
export const whatsappLink = (phone?: string | null) => {
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return digits.length === 10 ? `https://wa.me/91${digits}` : null;
};

/** Downloads rows as a CSV file that opens in Excel. */
export const downloadCsv = (name: string, rows: Record<string, unknown>[]) => {
  if (rows.length === 0) return;
  const cell = (value: unknown) => {
    const text = String(value ?? "");
    // Excel runs text that starts with these as a formula, and customers choose their own names
    const safe = typeof value !== "number" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))].map((r) => r.map(cell).join(","));
  const url = URL.createObjectURL(new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `${name}.csv` });
  link.click();
  URL.revokeObjectURL(url);
};
