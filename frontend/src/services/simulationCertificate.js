export async function certificatePdf(row, url) {
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake.js"), import("pdfmake/build/vfs_fonts.js"),
  ]);
  pdf.addVirtualFileSystem(fonts);
  return pdf.createPdf({
    pageSize: "A4", pageOrientation: "landscape", pageMargins: [52, 48],
    background: () => ({ canvas: [
      { type: "rect", x: 22, y: 22, w: 798, h: 551, lineWidth: 2, lineColor: "#4338ca" },
      { type: "rect", x: 30, y: 30, w: 782, h: 535, lineWidth: 1, lineColor: "#c7d2fe" },
    ] }),
    defaultStyle: { alignment: "center", color: "#172554", fontSize: 12 },
    content: [
      { text: "CAMPUSPILOT AI", characterSpacing: 4, bold: true, color: "#4338ca" },
      { text: "Certificate of Completion", fontSize: 32, margin: [0,18,0,8] },
      { text: "VIRTUAL JOB SIMULATION", characterSpacing: 2, color: "#0f766e" },
      { text: row.holder, fontSize: row.holder.length > 45 ? 16 : 26, bold: true, margin: [0,18,0,10] },
      "submitted all required tasks for",
      { text: row.title, fontSize: 17, bold: true, margin: [0,10,0,4] },
      { text: row.role, fontSize: 13 },
      { text: "Completed " + row.completedAt.slice(0,10) + " UTC", margin: [0,12,0,12] },
      { qr: url, fit: 104 },
      { text: "Verify this record", link: url, color: "#4338ca", margin: [0,8,0,3] },
      { text: row.certificate, fontSize: 10 },
      { text: "Self-paced practice only. This certificate does not establish employment, an internship or independently verified skills.", fontSize: 9, marginTop: 12 },
    ],
  });
}
