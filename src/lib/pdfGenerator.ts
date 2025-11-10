import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '@/integrations/supabase/client';

interface AccusedRecord {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone_1: string;
  phone_2: string | null;
  photo_url: string | null;
  fir_copy_url: string | null;
  crime_description: string;
  category: string;
  status: string;
  registered_at: string;
  registered_officer?: { first_name: string; last_name: string } | null;
  modified_officer?: { first_name: string; last_name: string } | null;
}

interface PDFOptions {
  startDate?: Date;
  endDate?: Date;
  role?: string;
  officerName?: string;
  designation?: string;
}

export async function generatePDF(records: AccusedRecord[], options: PDFOptions = {}) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = 20;

  // Header
  doc.setFontSize(18);
  doc.text('Police Department Record Management', pageWidth / 2, yPos, { align: 'center' });
  yPos += 10;

  doc.setFontSize(12);
  if (options.officerName && options.designation) {
    doc.text(`Exported by: ${options.officerName} - ${options.designation}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 7;
  }

  if (options.startDate && options.endDate) {
    doc.text(
      `Date Range: ${options.startDate.toLocaleDateString()} to ${options.endDate.toLocaleDateString()}`,
      pageWidth / 2,
      yPos,
      { align: 'center' }
    );
    yPos += 7;
  }

  doc.text(`Total Records: ${records.length}`, pageWidth / 2, yPos, { align: 'center' });
  yPos += 15;

  // Prepare table data
  const tableData: any[][] = [];

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    
    // Check if we need a new page
    if (yPos > pageHeight - 80) {
      doc.addPage();
      yPos = 20;
    }

    // Add photo if available (small thumbnail)
    let photoData = null;
    if (record.photo_url) {
      try {
        const response = await fetch(record.photo_url);
        const blob = await response.blob();
        const reader = new FileReader();
        photoData = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (error) {
        console.error('Error loading image:', error);
      }
    }

    const rowData: any[] = [
      i + 1,
      photoData ? 'Yes' : 'No',
      `${record.first_name} ${record.last_name}`,
      record.category,
      record.status,
      record.registered_officer
        ? `${record.registered_officer.first_name} ${record.registered_officer.last_name}`
        : 'N/A',
      record.modified_officer
        ? `${record.modified_officer.first_name} ${record.modified_officer.last_name}`
        : 'N/A',
      new Date(record.registered_at).toLocaleDateString(),
    ];

    tableData.push(rowData);

    // Add photo to PDF if available (after the row)
    if (photoData && yPos < pageHeight - 60) {
      try {
        doc.addImage(photoData, 'JPEG', pageWidth - 30, yPos - 5, 20, 20);
      } catch (error) {
        console.error('Error adding image to PDF:', error);
      }
    }
  }

  // Create table
  autoTable(doc, {
    head: [['#', 'Photo', 'Name', 'Category', 'Status', 'Registered By', 'Modified By', 'Date']],
    body: tableData,
    startY: yPos,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [66, 139, 202] },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 15 },
      2: { cellWidth: 40 },
      3: { cellWidth: 30 },
      4: { cellWidth: 30 },
      5: { cellWidth: 35 },
      6: { cellWidth: 35 },
      7: { cellWidth: 25 },
    },
  });

  // Add detailed information for each record on new pages
  const finalY = (doc as any).lastAutoTable.finalY || yPos;
  let currentY = finalY + 10;

  for (let i = 0; i < records.length; i++) {
    const record = records[i];

    if (currentY > pageHeight - 100) {
      doc.addPage();
      currentY = 20;
    }

    // Record header
    doc.setFontSize(14);
    doc.text(`Record ${i + 1}: ${record.first_name} ${record.last_name}`, 14, currentY);
    currentY += 10;

    doc.setFontSize(10);

    // Add photo if available
    if (record.photo_url) {
      try {
        const response = await fetch(record.photo_url);
        const blob = await response.blob();
        const reader = new FileReader();
        const photoData = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        doc.addImage(photoData, 'JPEG', 14, currentY, 40, 40);
        currentY += 45;
      } catch (error) {
        console.error('Error adding detailed image:', error);
      }
    }

    // Record details
    doc.text(`Category: ${record.category}`, 14, currentY);
    currentY += 7;
    doc.text(`Status: ${record.status}`, 14, currentY);
    currentY += 7;
    doc.text(`Phone 1: ${record.phone_1}`, 14, currentY);
    currentY += 7;
    if (record.phone_2) {
      doc.text(`Phone 2: ${record.phone_2}`, 14, currentY);
      currentY += 7;
    }
    if (record.email) {
      doc.text(`Email: ${record.email}`, 14, currentY);
      currentY += 7;
    }
    doc.text(`Registered By: ${record.registered_officer ? `${record.registered_officer.first_name} ${record.registered_officer.last_name}` : 'N/A'}`, 14, currentY);
    currentY += 7;
    if (record.modified_officer) {
      doc.text(`Modified By: ${record.modified_officer.first_name} ${record.modified_officer.last_name}`, 14, currentY);
      currentY += 7;
    }
    doc.text(`Registered Date: ${new Date(record.registered_at).toLocaleDateString()}`, 14, currentY);
    currentY += 7;

    // Crime description (may wrap)
    const descriptionLines = doc.splitTextToSize(`Crime Description: ${record.crime_description}`, pageWidth - 28);
    doc.text(descriptionLines, 14, currentY);
    currentY += descriptionLines.length * 5 + 5;

    // Add FIR image if available
    if (record.fir_copy_url && !record.fir_copy_url.endsWith('.pdf')) {
      try {
        if (currentY > pageHeight - 80) {
          doc.addPage();
          currentY = 20;
        }
        const response = await fetch(record.fir_copy_url);
        const blob = await response.blob();
        const reader = new FileReader();
        const firData = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        doc.text('FIR Copy:', 14, currentY);
        currentY += 7;
        doc.addImage(firData, 'JPEG', 14, currentY, 80, 60);
        currentY += 65;
      } catch (error) {
        console.error('Error adding FIR image:', error);
        doc.text('FIR Copy: Available (PDF)', 14, currentY);
        currentY += 7;
      }
    } else if (record.fir_copy_url) {
      doc.text('FIR Copy: Available (PDF)', 14, currentY);
      currentY += 7;
    }

    currentY += 5; // Spacing between records
  }

  // Generate filename
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `police_report_${timestamp}.pdf`;

  // Save PDF
  doc.save(filename);
}

