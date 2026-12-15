import "dotenv/config";
import * as readline from "node:readline/promises";
import { localBrowser, Stagehand } from "@browserbasehq/stagehand";
import { z } from "zod/v4";

const PriceSchema = z.object({
  price: z.string(),
});

async function main() {
  const browser = await localBrowser.launch();
  try {
    const stagehand = await Stagehand.create({
      browser,
      model: {
        modelName: "google/gemini-3.5-flash-lite",
        apiKey: process.env.GEMINI_API_KEY,
      },
    });

    try {
      const [page] = await browser.context.pages();
      const trials = 3;
      const pwLatencies: number[] = [];
      const shLatencies: number[] = [];
      let shSuccesses = 0;

      for (let i = 0; i < trials; i++) {
        await page.goto("https://books.toscrape.com/");

        // 1. Deterministic Playwright baseline
        const pwStart = performance.now();
        // TODO 1: Extract the first book's price using page.locator(...)
        const pwPrice = await page.locator('(//p[@class="price_color"])[1]').textContent();
        pwLatencies.push(performance.now() - pwStart);

        // 2. Probabilistic Stagehand extract
        const shStart = performance.now();
        try {
          // TODO 2: Extract the first book's price using stagehand.extract(..., PriceSchema)
          const res = await stagehand.extract("Extract the price of the first book on the page", PriceSchema);
          console.log(res);
          if (res.data.price.startsWith("£")) shSuccesses++;
          // Increment shSuccesses if extractResult.data.price matches expected format (e.g. starts with "£")
        } catch (err) {
          console.warn(`Trial ${i + 1} failed:`, err);
        }
        shLatencies.push(performance.now() - shStart);
      }

      // TODO 3: Compute and log average latency for Playwright vs Stagehand,
      // and Stagehand success rate (shSuccesses / trials).
      console.log(shSuccesses / trials);

      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      await rl.question("Press Enter to close browser...");
      rl.close();
    } finally {
      await stagehand.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
