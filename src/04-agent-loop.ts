import "dotenv/config";
import { localBrowser, Stagehand } from "@browserbasehq/stagehand";
import { z } from "zod/v4";

const BookSchema = z.object({
  title: z.string(),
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
      await page.goto("https://books.toscrape.com/");

      const steps = [
        "Click the 'Science' category link",
        "Click the first book on the page",
      ];

      const maxSteps = 5;
      let stepCount = 0;

      for (const instruction of steps) {
        if (++stepCount > maxSteps) {
          throw new Error(`Exceeded maxSteps (${maxSteps})`);
        }

        const prevUrl = await page.url();

        // TODO 1 (Observe): Call stagehand.observe(instruction)
        // Guard against empty results!
        const observedResult = await stagehand.observe(instruction);
        console.log("Observed result:", observedResult.data[0]);

        if(!observedResult.data[0]){
          throw new Error("No observation found");
        }

        // TODO 2 (Act): Execute stagehand.act(observeResult.data[0])
        const action = await stagehand.act(observedResult.data[0]);
        console.log("Action:", action);

        // TODO 3 (Verify): Check that await page.url() !== prevUrl
        // If it didn't change, log a warning or retry once.
        const newUrl = await page.url();
        console.log("New URL:", newUrl);
        if (newUrl === prevUrl) {
          console.warn("URL did not change after action");
        }
      }

      // TODO 4 (Extract): Extract the final book title & price using BookSchema
      // and log extractResult.data.
      const extractionInstruction = "Extract the book title and price from the page.";
      const extractionResult = await stagehand.extract(extractionInstruction, BookSchema);
      console.log("Extraction result:", extractionResult);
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
