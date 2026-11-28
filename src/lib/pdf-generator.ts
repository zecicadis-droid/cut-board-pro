// PDF Generator za CutMaster
// Generira profesionalne PDF dokumente za cut-listu i nesting plan

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Project, Part, NestingResult } from '@/types';

// Pomocna funkcija za formatiranje datuma
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('hr-HR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// Zamjena specijalnih karaktera za PDF (ako font ne podrzava)
function sanitizeText(text: string): string {
  return text
    .replace(/ć/g, 'c')
    .replace(/č/g, 'c')
    .replace(/đ/g, 'd')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/Ć/g, 'C')
    .replace(/Č/g, 'C')
    .replace(/Đ/g, 'D')
    .replace(/Š/g, 'S')
    .replace(/Ž/g, 'Z');
}

// Pomocna funkcija za prikaz kanta - PUNI TEKST sa oznakama smijera
function getKantText(part: Part): string {
  const uSmijeru = part.edgeBanding?.uSmjeruGoda || 0;
  const kontra = part.edgeBanding?.kontraSmjeraGoda || 0;
  
  const parts = [];
  if (uSmijeru === 1) parts.push('u smijeru goda: 1X');
  if (uSmijeru === 2) parts.push('u smijeru goda: 2X');
  if (kontra === 1) parts.push('kontra smijera goda: 1X');
  if (kontra === 2) parts.push('kontra smijera goda: 2X');
  
  return parts.length > 0 ? sanitizeText(parts.join(', ')) : 'Bez kanta';
}

// Kratka verzija za tablicu - sa oznakama smijera
function getKantShort(part: Part): string {
  const uSmijeru = part.edgeBanding?.uSmjeruGoda || 0;
  const kontra = part.edgeBanding?.kontraSmjeraGoda || 0;
  
  if (uSmijeru === 0 && kontra === 0) return '-';
  
  const parts = [];
  if (uSmijeru > 0) parts.push(`u smijeru goda: ${uSmijeru}X`);
  if (kontra > 0) parts.push(`kontra smijera: ${kontra}X`);
  
  return sanitizeText(parts.join('\n'));
}

// Generiraj PDF sa listom dijelova
export function generatePartsPDF(project: Project): void {
  const doc = new jsPDF();
  
  // Naslov
  doc.setFontSize(20);
  doc.text(sanitizeText('CutMaster - Krojna Lista'), 14, 20);
  
  // Info o projektu
  doc.setFontSize(12);
  doc.text(sanitizeText(`Projekt: ${project.name}`), 14, 32);
  doc.text(`Datum: ${formatDate(project.updatedAt)}`, 14, 40);
  if (project.description) {
    doc.text(sanitizeText(`Opis: ${project.description}`), 14, 48);
  }
  
  // Postavke
  doc.setFontSize(10);
  doc.text(sanitizeText(`Dimenzije ploce: ${project.settings.sheetLength} x ${project.settings.sheetWidth} mm`), 14, 58);
  
  // Grupiraj po materijalu
  const materialGroups: Record<string, Part[]> = {};
  project.parts.forEach((part) => {
    const key = part.materialName || part.material || 'Nepoznato';
    if (!materialGroups[key]) materialGroups[key] = [];
    materialGroups[key].push(part);
  });
  
  let startY = 68;
  
  Object.entries(materialGroups).forEach(([materialName, parts]) => {
    // Naslov materijala
    doc.setFontSize(12);
    doc.setTextColor(59, 130, 246);
    doc.text(sanitizeText(`Materijal: ${materialName}`), 14, startY);
    doc.setTextColor(0, 0, 0);
    
    // Tablica dijelova
    const tableData = parts.map((part, index) => [
      (index + 1).toString(),
      `${part.length}`,
      `${part.width}`,
      getKantShort(part),
      part.quantity.toString(),
      sanitizeText(part.notes || '-'),
    ]);
    
    autoTable(doc, {
      startY: startY + 4,
      head: [[
        '#', 
        sanitizeText('U smijeru goda (mm)'), 
        sanitizeText('Kontra smijera (mm)'), 
        'Kant', 
        'Kom', 
        'Napomena'
      ]],
      body: tableData,
      styles: {
        fontSize: 9,
        cellPadding: 3,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: 255,
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 30, halign: 'center' },
        2: { cellWidth: 30, halign: 'center' },
        3: { cellWidth: 45, halign: 'left' },
        4: { cellWidth: 15, halign: 'center' },
        5: { cellWidth: 'auto' },
      },
    });
    
    startY = (doc as any).lastAutoTable.finalY + 15;
    
    const maxWidth = (sheet.sheetLength ?? settings.sheetLength) * scale;
    const maxHeight = (sheet.sheetWidth ?? settings.sheetWidth) * scale;
    // Nova stranica ako treba
    if (startY > 250) {
      doc.addPage();
      startY = 20;
    }
  });
  
  // Sazetak
  const totalParts = project.parts.reduce((sum, p) => sum + p.quantity, 0);
  
  doc.setFontSize(11);
  doc.text(sanitizeText(`Ukupno jedinstvenih dijelova: ${project.parts.length}`), 14, startY);
  doc.text(sanitizeText(`Ukupno komada za rezanje: ${totalParts}`), 14, startY + 7);
  
  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.text(sanitizeText('Generirano pomocu CutMaster aplikacije'), 14, pageHeight - 10);
  
  // Spremi
  doc.save(`${project.name.replace(/\s+/g, '_')}_krojna_lista.pdf`);
}

// Generiraj PDF sa nesting planom
export function generateNestingPDF(
  project: Project,
  nestingResult: NestingResult,
  materialName?: string
): void {
  const doc = new jsPDF('landscape');
  const settings = project.settings;
  
  // Naslov
  doc.setFontSize(18);
  doc.text(sanitizeText('CutMaster - Plan Rezanja (Nesting)'), 14, 15);
  
  // Info
  doc.setFontSize(10);
  doc.text(sanitizeText(`Projekt: ${project.name} | Datum: ${formatDate(project.updatedAt)}`), 14, 24);
  if (materialName) {
    doc.text(sanitizeText(`Materijal: ${materialName}`), 14, 30);
  }
  doc.text(
    sanitizeText(`Potrebno ploca: ${nestingResult.totalSheets} | Efikasnost: ${nestingResult.efficiency.toFixed(1)}%${nestingResult.totalPrice ? ` | Cijena: ${nestingResult.totalPrice.toFixed(2)} KM` : ''}`),
    14,
    materialName ? 36 : 30
  );
  
  // Crtaj svaku plocu
  let yOffset = materialName ? 46 : 40;
  const scale = 0.08; // Skaliranje za prikaz
  const maxWidth = settings.sheetLength * scale;
  const maxHeight = settings.sheetWidth * scale;
  
  nestingResult.sheets.forEach((sheet, sheetIndex) => {
    // Nova stranica ako treba
    if (yOffset + maxHeight > 180) {
      doc.addPage();
      yOffset = 20;
    }
    
    // Okvir ploce
    doc.setDrawColor(100, 100, 100);
    doc.setFillColor(240, 240, 240);
    doc.rect(14, yOffset, maxWidth, maxHeight, 'FD');
    
    // Naslov ploce
    doc.setFontSize(9);
    doc.text(
      sanitizeText(`Ploca ${sheetIndex + 1} (${sheet.sheetLength ?? settings.sheetLength}x${sheet.sheetWidth ?? settings.sheetWidth} mm) - Otpad: ${sheet.wastePercentage.toFixed(1)}%`),
      14,
      yOffset - 2
    );
    
    // Crtaj dijelove
    sheet.pieces.forEach((piece, pieceIndex) => {
      const w = (piece.rotated ? piece.part.width : piece.part.length) * scale;
      const h = (piece.rotated ? piece.part.length : piece.part.width) * scale;
      const x = 14 + piece.x * scale;
      const y = yOffset + piece.y * scale;
      
      // Boja dijela (razlicite boje za lakse razlikovanje)
      const colors = [
        [59, 130, 246],
        [34, 197, 94],
        [249, 115, 22],
        [168, 85, 247],
        [236, 72, 153],
        [20, 184, 166],
      ];
      const color = colors[pieceIndex % colors.length];
      
      doc.setFillColor(color[0], color[1], color[2]);
      doc.setDrawColor(0, 0, 0);
      doc.rect(x, y, w, h, 'FD');
      
      // Dimenzije dijela (ako stane)
      if (w > 15 && h > 8) {
        doc.setFontSize(6);
        doc.setTextColor(255, 255, 255);
        const dimText = `${piece.part.length}x${piece.part.width}`;
        doc.text(dimText, x + 2, y + h / 2);
        doc.setTextColor(0, 0, 0);
      }
    });
    
    if (sheet.offcuts?.length) {
      doc.setFontSize(7);
      const text = 'Upotrebljivi ostaci (mm): ' + sheet.offcuts.map(r=>`${r.width}x${r.height}`).join(', ');
      doc.text(doc.splitTextToSize(sanitizeText(text), 260),14,yOffset + maxHeight + 5);
    }
    yOffset += maxHeight + 20;
  });
  
  // Legenda na zadnjoj stranici
  doc.addPage();
  doc.setFontSize(14);
  doc.text('Legenda dijelova', 14, 20);
  if (nestingResult.unplaced?.length) { doc.setFontSize(9); doc.text(sanitizeText(`UPOZORENJE: ${nestingResult.unplaced.length} komada nije stalo. Plan nije potpun.`),14,27); }
  
  // Filtriraj dijelove po materijalu ako je specificirano
  const partsForLegend = materialName 
    ? project.parts.filter(p => (p.materialName || p.material) === materialName || p.material === materialName)
    : project.parts;
  
  const legendData = partsForLegend.map((part, index) => [
    (index + 1).toString(),
    sanitizeText(part.materialName || part.material),
    `${part.length} x ${part.width} mm`,
    getKantText(part),
    part.quantity.toString(),
  ]);
  
  autoTable(doc, {
    startY: 28,
    head: [['#', 'Materijal', 'Dimenzije', 'Kant', sanitizeText('Kolicina')]],
    body: legendData,
    styles: { 
      fontSize: 10,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [59, 130, 246] },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 50 },
      2: { cellWidth: 40 },
      3: { cellWidth: 60 },
      4: { cellWidth: 25 },
    },
  });
  
  const fileName = materialName 
    ? `${project.name.replace(/\s+/g, '_')}_nesting_${materialName.replace(/\s+/g, '_')}.pdf`
    : `${project.name.replace(/\s+/g, '_')}_nesting.pdf`;
  
  doc.save(fileName);
}

// Export CSV - PUNI TEKST
export function exportToCSV(project: Project): void {
  const headers = [
    'Materijal',
    'U smijeru goda (mm)', 
    'Kontra smijera goda (mm)', 
    'Kolicina', 
    'Kant U smijeru goda', 
    'Kant Kontra smijera goda', 
    'Napomena'
  ];
  
  const rows = project.parts.map((part) => {
    const uSmijeru = part.edgeBanding?.uSmjeruGoda || 0;
    const kontra = part.edgeBanding?.kontraSmjeraGoda || 0;
    
    return [
      sanitizeText(part.materialName || part.material || ''),
      part.length,
      part.width,
      part.quantity,
      uSmijeru === 0 ? 'NE' : uSmijeru === 1 ? '1X (jedna strana)' : '2X (obje strane)',
      kontra === 0 ? 'NE' : kontra === 1 ? '1X (jedna strana)' : '2X (obje strane)',
      sanitizeText(part.notes || ''),
    ];
  });
  
  const csvContent = [
    headers.join(';'),
    ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';')),
  ].join('\n');
  
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${project.name.replace(/\s+/g, '_')}_export.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
