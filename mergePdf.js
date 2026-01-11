import fs from "fs";
import { PDFDocument } from "pdf-lib";

export async function mergePDFs(pdfFiles, outputFilePath) {
  const mergedPdf = await PDFDocument.create();

  for (const file of pdfFiles) {
    const pdfBytes = fs.readFileSync(file);
    const pdf = await PDFDocument.load(pdfBytes);
    const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    pages.forEach(p => mergedPdf.addPage(p));
  }

  const mergedBytes = await mergedPdf.save();
  fs.writeFileSync(outputFilePath, mergedBytes);
}
