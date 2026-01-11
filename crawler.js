import { chromium } from "playwright";

export async function crawlWebsite(startUrl, maxPages = 10) {
  const browser = await chromium.launch({ headless: true });

  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
  });

  const page = await context.newPage();

  const visited = new Set();
  const queue = [startUrl];
  const origin = new URL(startUrl).origin;

  try {
    while (queue.length && visited.size < maxPages) {
      const currentUrl = queue.shift();
      if (visited.has(currentUrl)) continue;

      try {
        console.log(`🔍 Crawling: ${currentUrl}`);

        await page.goto(currentUrl, {
          waitUntil: "domcontentloaded",
          timeout: 30000
        });

        visited.add(currentUrl);

        const links = await page.evaluate(() =>
          Array.from(document.querySelectorAll("a"))
            .map(a => a.href)
            .filter(href => href && href.startsWith(location.origin))
        );

        for (const link of links) {
          if (!visited.has(link) && !queue.includes(link)) {
            queue.push(link);
          }
        }
      } catch {
        console.warn(`⚠️ Skipped: ${currentUrl}`);
      }
    }
  } finally {
    await browser.close();
  }

  console.log(`✅ Crawling completed. Pages found: ${visited.size}`);
  return Array.from(visited);
}
