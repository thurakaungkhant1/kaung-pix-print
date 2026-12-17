/** One CSV cell: quoted when needed, and text that a spreadsheet would run as a formula is neutralised. */
export const csvCell = (v: unknown): string => {
  let s = String(v ?? "");
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
