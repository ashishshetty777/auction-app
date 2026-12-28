// Roster downloads for the Players page: one row per player, as a CSV, an
// Excel workbook or a PDF. The PDF and Excel writers load only when asked for.

export type RosterFormat = 'csv' | 'xlsx' | 'pdf';

export interface RosterRow {
  name: string;
  jerseyName: string;
  jerseyNumber: string;
  jerseySize: string;
  team: string;
}

const HEADER = ['Name', 'Name on jersey', 'Jersey number', 'Jersey size', 'Team'];

const cells = (r: RosterRow) => [r.name, r.jerseyName, r.jerseyNumber, r.jerseySize, r.team];

function save(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** `fileName` comes without an extension; `title` heads the PDF. */
export async function downloadRoster(
  format: RosterFormat,
  rows: RosterRow[],
  { title, fileName }: { title: string; fileName: string },
) {
  if (format === 'csv') {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [HEADER, ...rows.map(cells)].map(line => line.map(cell).join(','));
    // BOM so Excel opens the names in UTF-8
    save(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv' }), `${fileName}.csv`);
    return;
  }

  if (format === 'xlsx') {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const data = [
      HEADER.map(value => ({ value, fontWeight: 'bold' as const })),
      // Jersey numbers stay text so "07" keeps its zero
      ...rows.map(r => cells(r).map(value => ({ value, type: String }))),
    ];
    const blob = await writeExcelFile(data, {
      columns: [{ width: 30 }, { width: 22 }, { width: 14 }, { width: 12 }, { width: 32 }],
    }).toBlob();
    save(blob, `${fileName}.xlsx`);
    return;
  }

  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text(`${rows.length} ${rows.length === 1 ? 'player' : 'players'}`, 14, 25);
  autoTable(doc, {
    startY: 30,
    head: [HEADER],
    body: rows.map(cells),
    styles: { fontSize: 10, cellPadding: 2.5 },
    headStyles: { fillColor: [20, 24, 40] },
  });
  doc.save(`${fileName}.pdf`);
}
