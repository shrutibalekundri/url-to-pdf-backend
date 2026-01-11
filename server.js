import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import archiver from "archiver";
import { fileURLToPath } from "url";

import { crawlWebsite } from "./crawler.js";
import { generatePDF } from "./pdfGenerator.js";
import { mergePDFs } from "./mergePdf.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const OUTPUT_DIR = path.join(__dirname, "output");
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);

// Serve PDFs + ZIP
app.use("/output", express.static(OUTPUT_DIR));

/* ---------- CLEAN OUTPUT FOLDER ---------- */
const cleanOutputDir = () => {
  fs.readdirSync(OUTPUT_DIR).forEach(file => {
    fs.unlinkSync(path.join(OUTPUT_DIR, file));
  });
};

/* ---------- ZIP CREATION ---------- */
const createZip = (zipName = "website_pdfs.zip") => {
  return new Promise((resolve, reject) => {
    const zipPath = path.join(OUTPUT_DIR, zipName);
    const output = fs.createWriteStream(zipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    archive.pipe(output);

    fs.readdirSync(OUTPUT_DIR).forEach(file => {
      if (file.endsWith(".pdf")) {
        archive.file(path.join(OUTPUT_DIR, file), { name: file });
      }
    });

    archive.finalize();

    output.on("close", () => resolve(zipName));
    archive.on("error", err => reject(err));
  });
};

/* ---------- CONVERT API ---------- */
app.post("/convert", async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "URL required" });

  try {
    // Clean previous files
    cleanOutputDir();

    const pages = await crawlWebsite(url);

    const results = [];
    const pdfPaths = [];

    await Promise.all(
      pages.map(async (pageUrl, i) => {
        const pdfName = `page_${i + 1}.pdf`;
        const pdfPath = path.join(OUTPUT_DIR, pdfName);

        const videoDetected = await generatePDF(pageUrl, pdfPath);

        results.push({
          pageUrl,
          pdf: pdfName,
          videoDetected
        });

        pdfPaths.push(pdfPath);
      })
    );

    const mergedPdfPath = path.join(OUTPUT_DIR, "merged.pdf");
    await mergePDFs(pdfPaths, mergedPdfPath);

    const zipFile = await createZip();

    res.json({
      pages: results,
      mergedPdf: "merged.pdf",
      zipFile
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Conversion failed" });
  }
});

app.listen(5000, () =>
  console.log("✅ Backend running at http://localhost:5000")
);
