import "dotenv/config";
import { localBrowser, Stagehand } from "@browserbasehq/stagehand";

async function main() {
  const browser = await localBrowser.launch();
  try {
    const stagehand = await Stagehand.create({
      browser,
      model: {
        modelName: "google/gemini-3.5-flash-lite", // or your preferred model
        apiKey: process.env.GEMINI_API_KEY,
      },
    });

    try {
      const [page] = await browser.context.pages();
      await page.goto("https://books.toscrape.com/");

      // TODO 1: Call stagehand.observe() to find interactive elements (e.g., top story links)
      const observeResult = await stagehand.observe("Find the book links on this page");

      // TODO 2: Log observeResult.data and inspect each item's
      console.log(observeResult.data)
      // selector, description, method, and arguments.

      // TODO 3: Try a targeted instruction (e.g., "Find the 'More' link at the bottom")
      // and compare the returned selector with what you'd write in pure Playwright.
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
