import "dotenv/config";
import * as fs from "node:fs/promises";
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

      // TODO 1: Capture a viewport screenshot with page.screenshot()
      // and save it to "screenshot-before.png" using fs.writeFile.
      await page.screenshot({ path: "screenshot-before.png" });

      // TODO 2: Perform a DOM-grounded action (e.g., observe + act to click "Travel")
      await stagehand.observe("Travel");
      await stagehand.act("Travel");

      // TODO 3: Capture a second screenshot ("screenshot-after.png")
      // and compare file sizes / visual state.
      await page.screenshot({ path: "screenshot-after.png" });
      // Think: If a <canvas> or unlabeled SVG changed, observe() wouldn't see it—
      // how would you verify it using a VLM?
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
