// PDF Generator za CutMaster
// Generira profesionalne PDF dokumente za cut-listu i nesting plan

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Project, Part, NestingResult, Sheet } from '@/types';

// Pomoćna funkcija za formatiranje datuma
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('hr-HR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// Pomoćna funkcija za prikaz kanta
function getKantText(part: Part): string {
  const kantParts = [];
  if (part.edgeBanding?.uSmjeruGoda) kantParts.push('U smjeru');
  if (part.edgeBanding?.kontraSmjeraGoda) kantParts.push('Kontra');
  return kantParts.length > 0 ? kantParts.join(', ') : '-';
}

// Generiraj PDF sa listom dijelova
export function generatePartsPDF(project: Project): void {
  const doc = new jsPDF();
  
  // Naslov
  doc.setFontSize(20);
  doc.text('CutMaster - Krojna Lista', 14, 20);
  
  // Info o projektu
  doc.setFontSize(12);
  doc.text(`Projekt: ${project.name}`, 14, 32);
  doc.text(`Datum: ${formatDate(project.updatedAt)}`, 14, 40);
  if (project.description) {
    doc.text(`Opis: ${project.description}`, 14, 48);
  }
  
  // Postavke
  doc.setFontSize(10);
  doc.text(`Materijal: ${project.settings.materialName || project.settings.material}`, 14, 58);
  doc.text(`Dimenzije ploče: ${project.settings.sheetLength} x ${project.settings.sheetWidth} mm`, 14, 64);
  doc.text(`Debljina: ${project.settings.sheetThickness} mm | Kerf: ${project.settings.kerfWidth} mm`, 14, 70);
  
  // Tablica dijelova
  const tableData = project.parts.map((part, index) => [
    (index + 1).toString(),
    part.name,
    `${part.length}`,
    `${part.width}`,
    getKantText(part),
    part.quantity.toString(),
    part.notes || '-',
  ]);
  
  autoTable(doc, {
    startY: 80,
    head: [['#', 'Naziv', 'U smjeru goda', 'Kontra goda', 'Kant', 'Kom', 'Napomena']],
    body: tableData,
    styles: {
      fontSize: 9,
      cellPadding: 3,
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
      1: { cellWidth: 40 },
      2: { cellWidth: 25, halign: 'center' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 30, halign: 'center' },
      5: { cellWidth: 15, halign: 'center' },
    },
  });
  
  // Sažetak
  const totalParts = project.parts.reduce((sum, p) => sum + p.quantity, 0);
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  doc.setFontSize(11);
  doc.text(`Ukupno jedinstvenih dijelova: ${project.parts.length}`, 14, finalY);
  doc.text(`Ukupno komada za rezanje: ${totalParts}`, 14, finalY + 7);
  
  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.text('Generirano pomoću CutMaster aplikacije', 14, pageHeight - 10);
  
  // Spremi
  doc.save(`${project.name.replace(/\s+/g, '_')}_krojna_lista.pdf`);
}

// Generiraj PDF sa cut-listom (sa kerf kompenzacijom)
export function generateCutListPDF(project: Project): void {
  const doc = new jsPDF();
  const kerf = project.settings.kerfWidth;
  
  // Naslov
  doc.setFontSize(20);
  doc.text('CutMaster - Lista Rezova', 14, 20);
  
  // Info
  doc.setFontSize(12);
  doc.text(`Projekt: ${project.name}`, 14, 32);
  doc.text(`Datum: ${formatDate(project.updatedAt)}`, 14, 40);
  
  doc.setFontSize(10);
  doc.setTextColor(220, 38, 38);
  doc.text(`NAPOMENA: Dimenzije uključuju kompenzaciju za pilu (kerf: ${kerf} mm)`, 14, 50);
  doc.setTextColor(0, 0, 0);
  
  // Tablica sa cut dimenzijama
  const tableData = project.parts.flatMap((part) => {
    const rows = [];
    for (let i = 0; i < part.quantity; i++) {
      rows.push([
        part.name + (part.quantity > 1 ? ` (${i + 1}/${part.quantity})` : ''),
        `${part.length}`,
        `${part.width}`,
        `${part.length + kerf}`,
        `${part.width + kerf}`,
        getKantText(part),
      ]);
    }
    return rows;
  });
  
  autoTable(doc, {
    startY: 58,
    head: [['Naziv', 'U smjeru', 'Kontra', 'Rez U smj.', 'Rez Kontra', 'Kant']],
    body: tableData,
    styles: {
      fontSize: 9,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [34, 197, 94],
      textColor: 255,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center', fillColor: [254, 249, 195] },
      4: { halign: 'center', fillColor: [254, 249, 195] },
      5: { halign: 'center' },
    },
  });
  
  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.text('Generirano pomoću CutMaster aplikacije', 14, pageHeight - 10);
  
  doc.save(`${project.name.replace(/\s+/g, '_')}_cut_lista.pdf`);
}

// Generiraj PDF sa nesting planom
export function generateNestingPDF(
  project: Project,
  nestingResult: NestingResult
): void {
  const doc = new jsPDF('landscape');
  const settings = project.settings;
  
  // Naslov
  doc.setFontSize(18);
  doc.text('CutMaster - Plan Rezanja (Nesting)', 14, 15);
  
  // Info
  doc.setFontSize(10);
  doc.text(`Projekt: ${project.name} | Datum: ${formatDate(project.updatedAt)}`, 14, 24);
  doc.text(
    `Potrebno ploča: ${nestingResult.totalSheets} | Efikasnost: ${nestingResult.efficiency.toFixed(1)}%`,
    14,
    30
  );
  
  // Crtaj svaku ploču
  let yOffset = 40;
  const scale = 0.08; // Skaliranje za prikaz
  const maxWidth = settings.sheetLength * scale;
  const maxHeight = settings.sheetWidth * scale;
  
  nestingResult.sheets.forEach((sheet, sheetIndex) => {
    // Nova stranica ako treba
    if (yOffset + maxHeight > 180) {
      doc.addPage();
      yOffset = 20;
    }
    
    // Okvir ploče
    doc.setDrawColor(100, 100, 100);
    doc.setFillColor(240, 240, 240);
    doc.rect(14, yOffset, maxWidth, maxHeight, 'FD');
    
    // Naslov ploče
    doc.setFontSize(9);
    doc.text(
      `Ploča ${sheetIndex + 1} - Otpad: ${sheet.wastePercentage.toFixed(1)}%`,
      14,
      yOffset - 2
    );
    
    // Crtaj dijelove
    sheet.pieces.forEach((piece, pieceIndex) => {
      const w = (piece.rotated ? piece.part.width : piece.part.length) * scale;
      const h = (piece.rotated ? piece.part.length : piece.part.width) * scale;
      const x = 14 + piece.x * scale;
      const y = yOffset + piece.y * scale;
      
      // Boja dijela (različite boje za lakše razlikovanje)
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
      
      // Naziv dijela (ako stane)
      if (w > 15 && h > 8) {
        doc.setFontSize(6);
        doc.setTextColor(255, 255, 255);
        const text = piece.part.name.substring(0, 12);
        doc.text(text, x + 2, y + h / 2);
        doc.setTextColor(0, 0, 0);
      }
    });
    
    yOffset += maxHeight + 20;
  });
  
  // Legenda na zadnjoj stranici
  doc.addPage();
  doc.setFontSize(14);
  doc.text('Legenda dijelova', 14, 20);
  
  const legendData = project.parts.map((part, index) => [
    (index + 1).toString(),
    part.name,
    `${part.length} x ${part.width} mm`,
    getKantText(part),
    part.quantity.toString(),
  ]);
  
  autoTable(doc, {
    startY: 28,
    head: [['#', 'Naziv', 'Dimenzije', 'Kant', 'Količina']],
    body: legendData,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [59, 130, 246] },
  });
  
  doc.save(`${project.name.replace(/\s+/g, '_')}_nesting.pdf`);
}

// Export CSV
export function exportToCSV(project: Project): void {
  const headers = ['Naziv', 'U smjeru goda (mm)', 'Kontra smjera goda (mm)', 'Debljina (mm)', 'Količina', 'Kant U smjeru', 'Kant Kontra', 'Materijal', 'Napomena'];
  
  const rows = project.parts.map((part) => [
    part.name,
    part.length,
    part.width,
    part.thickness,
    part.quantity,
    part.edgeBanding?.uSmjeruGoda ? 'DA' : 'NE',
    part.edgeBanding?.kontraSmjeraGoda ? 'DA' : 'NE',
    part.material || project.settings.materialName || project.settings.material,
    part.notes || '',
  ]);
  
  const csvContent = [
    headers.join(';'),
    ...rows.map((row) => row.join(';')),
  ].join('\n');
  
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${project.name.replace(/\s+/g, '_')}_export.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
