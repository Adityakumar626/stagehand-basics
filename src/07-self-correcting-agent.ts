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

      const attempts = [
        "Click the 'NonExistentCategory' link", // Deliberate failure
        "Click the 'Mystery' category link",     // Recovery fallback
      ];

      for (const instruction of attempts) {
        const prevUrl = await page.url();

        // TODO 1: Call stagehand.observe(instruction)
        // If observeResult.data.length === 0, log a recovery message and `continue` to the next attempt.
        const observeResult = await stagehand.observe(instruction);
        if (!observeResult.data.length) {
          console.warn(`No element found for "${instruction}", trying fallback...`);
          continue;
        }

        // TODO 2: Execute stagehand.act(observeResult.data[0]) and verify `await page.url() !== prevUrl`.
        // If URL changed, log success and `break` out of the retry loop.
        const actResult = await stagehand.act(observeResult.data[0]);
        if (await page.url() !== prevUrl) {
          break;
        }
      }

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
