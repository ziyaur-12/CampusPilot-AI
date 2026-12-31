export const headers = ["name", "email", "branch", "cgpa", "backlogs"];

export function parseRows(matrix) {
  const [first, ...rows] = matrix.filter(row => row.some(v => String(v ?? "").trim()));
  if (first?.map(v => String(v).trim().toLowerCase()).join(",") !== headers.join(","))
    throw new Error("Use these headers in order: " + headers.join(", "));
  if (!rows.length || rows.length > 500) throw new Error("Import 1 to 500 students at a time.");
  return rows.map((row,i) => {
    const cells = headers.map((_,j) => String(row[j] ?? "").trim());
    if (cells.some(v => !v) || !Number.isFinite(+cells[3]) || !Number.isInteger(+cells[4]))
      throw new Error("Check row " + (i+2) + " for missing or invalid values.");
    return { name: cells[0], email: cells[1], branch: cells[2], cgpa: +cells[3], backlogs: +cells[4] };
  });
}

export async function readRoster(file) {
  if (!file.size || file.size > 2000000) throw new Error("Select a CSV or XLSX under 2 MB.");
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    return parseRows(await readSheet(file));
  }
  const { default: Papa } = await import("papaparse");
  const result = Papa.parse(await file.text(), { delimiter: ",", skipEmptyLines: true });
  if (result.errors.length) throw new Error("Check the CSV formatting.");
  return parseRows(result.data);
}

export async function buildReport(format, title, rows) {
  if (format === "Excel") {
    const { default: write } = await import("write-excel-file/browser");
    return write(rows,
      { columns: rows[0].map(() => ({ width: 24 })) });
  }
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake.js"), import("pdfmake/build/vfs_fonts.js"),
  ]);
  pdf.addVirtualFileSystem(fonts);
  return pdf.createPdf({ pageOrientation: "landscape", defaultStyle: { fontSize: 9 },
    content: [{ text: title, bold: true, fontSize: 16, marginBottom: 16 },
      { table: { headerRows: 1, widths: ["*", "*", 75, 38, 48, 60, 65], body: rows } }] });
}

export async function report(format, title, rows) {
  const doc = await buildReport(format, title, rows);
  return format === "Excel" ? doc.toFile("placements.xlsx") : doc.download("placements.pdf");
}
