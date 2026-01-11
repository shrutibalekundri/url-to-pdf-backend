import { chromium } from "playwright";

export async function generatePDF(url, outputPath) {
  const browser = await chromium.launch({ headless: true });

  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
  });

  const page = await context.newPage();

  try {
    console.log(`🧾 Generating PDF: ${url}`);

    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 45000
    });

    await page.waitForTimeout(3000);

    const videoDetected = await page.evaluate(() => {
      return (
        document.querySelector("video") !== null ||
        document.querySelector("iframe[src*='youtube']") !== null
      );
    });

    await page.pdf({
      path: outputPath,
      format: "A4",
      printBackground: true
    });

    return videoDetected;

  } catch (error) {
    console.error(`❌ PDF failed for ${url}`);
    return false;
  } finally {
    await browser.close();
  }
}
