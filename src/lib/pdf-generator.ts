// PDF Generator za CutMaster
// Generira profesionalne PDF dokumente za cut-listu i nesting plan

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Project, Part, NestingResult } from '@/types';

// Pomoćna funkcija za formatiranje datuma
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('hr-HR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// Pomoćna funkcija za prikaz kanta - PUNI TEKST
function getKantText(part: Part): string {
  const uSmjeru = part.edgeBanding?.uSmjeruGoda || 0;
  const kontra = part.edgeBanding?.kontraSmjeraGoda || 0;
  
  const parts = [];
  if (uSmjeru === 1) parts.push('U smjeru goda: 1X');
  if (uSmjeru === 2) parts.push('U smjeru goda: 2X');
  if (kontra === 1) parts.push('Kontra smjera: 1X');
  if (kontra === 2) parts.push('Kontra smjera: 2X');
  
  return parts.length > 0 ? parts.join(', ') : 'Bez kanta';
}

// Kratka verzija za tablicu
function getKantShort(part: Part): string {
  const uSmjeru = part.edgeBanding?.uSmjeruGoda || 0;
  const kontra = part.edgeBanding?.kontraSmjeraGoda || 0;
  
  if (uSmjeru === 0 && kontra === 0) return '-';
  
  const parts = [];
  if (uSmjeru > 0) parts.push(`↕${uSmjeru}X`);
  if (kontra > 0) parts.push(`↔${kontra}X`);
  
  return parts.join(' ');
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
  doc.text(`Dimenzije ploče: ${project.settings.sheetLength} x ${project.settings.sheetWidth} mm`, 14, 58);
  doc.text(`Debljina: ${project.settings.sheetThickness} mm`, 14, 64);
  
  // Grupiraj po materijalu
  const materialGroups: Record<string, Part[]> = {};
  project.parts.forEach((part) => {
    const key = part.materialName || part.material || 'Nepoznato';
    if (!materialGroups[key]) materialGroups[key] = [];
    materialGroups[key].push(part);
  });
  
  let startY = 74;
  
  Object.entries(materialGroups).forEach(([materialName, parts]) => {
    // Naslov materijala
    doc.setFontSize(12);
    doc.setTextColor(59, 130, 246);
    doc.text(`Materijal: ${materialName}`, 14, startY);
    doc.setTextColor(0, 0, 0);
    
    // Tablica dijelova
    const tableData = parts.map((part, index) => [
      (index + 1).toString(),
      part.name || materialName,
      `${part.length}`,
      `${part.width}`,
      getKantShort(part),
      part.quantity.toString(),
      part.notes || '-',
    ]);
    
    autoTable(doc, {
      startY: startY + 4,
      head: [['#', 'Naziv', 'U smjeru goda (mm)', 'Kontra smjera (mm)', 'Kant', 'Kom', 'Napomena']],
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
        1: { cellWidth: 35 },
        2: { cellWidth: 30, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
        5: { cellWidth: 15, halign: 'center' },
        6: { cellWidth: 'auto' },
      },
    });
    
    startY = (doc as any).lastAutoTable.finalY + 15;
    
    // Nova stranica ako treba
    if (startY > 250) {
      doc.addPage();
      startY = 20;
    }
  });
  
  // Sažetak
  const totalParts = project.parts.reduce((sum, p) => sum + p.quantity, 0);
  
  doc.setFontSize(11);
  doc.text(`Ukupno jedinstvenih dijelova: ${project.parts.length}`, 14, startY);
  doc.text(`Ukupno komada za rezanje: ${totalParts}`, 14, startY + 7);
  
  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.text('Generirano pomoću CutMaster aplikacije', 14, pageHeight - 10);
  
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
  doc.text('CutMaster - Plan Rezanja (Nesting)', 14, 15);
  
  // Info
  doc.setFontSize(10);
  doc.text(`Projekt: ${project.name} | Datum: ${formatDate(project.updatedAt)}`, 14, 24);
  if (materialName) {
    doc.text(`Materijal: ${materialName}`, 14, 30);
  }
  doc.text(
    `Potrebno ploča: ${nestingResult.totalSheets} | Efikasnost: ${nestingResult.efficiency.toFixed(1)}%${nestingResult.totalPrice ? ` | Cijena: ${nestingResult.totalPrice.toFixed(2)} KM` : ''}`,
    14,
    materialName ? 36 : 30
  );
  
  // Crtaj svaku ploču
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
        const text = (piece.part.name || piece.part.materialName || '').substring(0, 12);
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
  
  // Filtriraj dijelove po materijalu ako je specificirano
  const partsForLegend = materialName 
    ? project.parts.filter(p => (p.materialName || p.material) === materialName || p.material === materialName)
    : project.parts;
  
  const legendData = partsForLegend.map((part, index) => [
    (index + 1).toString(),
    part.name || part.materialName || part.material,
    `${part.length} x ${part.width} mm`,
    getKantText(part),
    part.quantity.toString(),
  ]);
  
  autoTable(doc, {
    startY: 28,
    head: [['#', 'Naziv', 'Dimenzije', 'Kant', 'Količina']],
    body: legendData,
    styles: { 
      fontSize: 10,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [59, 130, 246] },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 60 },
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
    'Naziv',
    'U smjeru goda (mm)', 
    'Kontra smjera goda (mm)', 
    'Debljina (mm)', 
    'Količina', 
    'Kant U smjeru goda', 
    'Kant Kontra smjera goda', 
    'Napomena'
  ];
  
  const rows = project.parts.map((part) => {
    const uSmjeru = part.edgeBanding?.uSmjeruGoda || 0;
    const kontra = part.edgeBanding?.kontraSmjeraGoda || 0;
    
    return [
      part.materialName || part.material || '',
      part.name || '',
      part.length,
      part.width,
      part.thickness,
      part.quantity,
      uSmjeru === 0 ? 'NE' : uSmjeru === 1 ? '1X (jedna strana)' : '2X (obje strane)',
      kontra === 0 ? 'NE' : kontra === 1 ? '1X (jedna strana)' : '2X (obje strane)',
      part.notes || '',
    ];
  });
  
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
