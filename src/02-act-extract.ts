import "dotenv/config";
import { localBrowser, Stagehand } from "@browserbasehq/stagehand";
import { z } from "zod/v4";

const BookDetailSchema = z.object({
  title: z.string(),
  price: z.string(),
  availability: z.string(),
  upc: z.string(),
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
      await page.goto("https://books.toscrape.com/");

      // TODO 1 (Observe): Observe the first book link on the page
      const observeResult = await stagehand.observe("Find the link to the first book");

      // TODO 2 (Act): Pass observeResult.data[0] directly into stagehand.act(...)
      const [firstAction] = observeResult.data;
      if (!firstAction) throw new Error("No matching element found");
      await stagehand.act(firstAction);
      // Notice that passing an ObserveResult skips the extra LLM call.

      // TODO 3 (Verify): Assert navigation succeeded (e.g. check page.url())
      // and use stagehand.extract(instruction, BookDetailSchema) to extract structured data.
      // Log extractResult.data.
      console.log("Navigated to:", await page.url());

      const extractResult = await stagehand.extract(
        "Extract the book title, price, availability, and UPC from this page",
        BookDetailSchema,
      );
      console.log("Extracted:", extractResult.data);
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
