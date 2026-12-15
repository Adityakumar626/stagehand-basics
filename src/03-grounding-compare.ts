import "dotenv/config";
import * as readline from "node:readline/promises";
import { localBrowser, Stagehand } from "@browserbasehq/stagehand";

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
      await page.goto("https://books.toscrape.com/");

      // 1. Deterministic Playwright locator (0 tokens, ~1-5ms)
      const pwStart = performance.now();
      // TODO 1: Locate the "Travel" category link using Playwright (e.g., page.locator("a", { hasText: "Travel" }))
      // and log its href or textContent + elapsed ms.

      const text = await page.locator('//a[contains(text(), "Travel")]').textContent();
      console.log("Playwright text:", text?.trim());



      // 2. Stagehand DOM/Accessibility Tree grounding
      const shStart = performance.now();
      // TODO 2: Use stagehand.observe("Find the Travel category link")
      // Log observeResult.data[0] and elapsed ms.

      const observeResult = await stagehand.observe(
        "Find the Travel category link"
      );
      console.log("Observe data:", observeResult.data[0]);


      // TODO 3: Compare:
      // - Latency difference (ms)
      // - Token cost (check Stagehand INFO log)
      // - What happens if the link text changes from "Travel" to "Travel & Adventure"?
      const pwMs = performance.now() - pwStart;
      console.log(`Playwright locator took ${pwMs.toFixed(1)}ms`);

      const shMs = performance.now() - shStart;
      console.log(`Stagehand observe took ${shMs.toFixed(1)}ms\n`);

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
