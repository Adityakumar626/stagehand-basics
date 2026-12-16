import "dotenv/config";
import * as readline from "node:readline/promises";
import { localBrowser, Stagehand } from "@browserbasehq/stagehand";
import { z } from "zod/v4";
import { fileURLToPath } from "node:url";

export const HotelSchema = z.object({
  name: z.string(),
  price_per_night: z.string().optional(),
  rating: z.string().optional(),
  amenities: z.array(z.string()).optional(),
});

export const HotelSearchResultSchema = z.object({
  hotels: z.array(HotelSchema),
});

export type HotelSearchResult = z.infer<typeof HotelSearchResultSchema>;

export async function searchHotels(
  destination: string,
  checkIn: string,
  checkOut: string,
): Promise<HotelSearchResult> {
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
      // Using a public demo booking site; swap for your target travel site as needed
      await page.goto("https://www.agoda.com/");
      await page.waitForTimeout(3000);

      // sign-in popups handling
      const signInModal = await stagehand.observe(
        "Find the close or dismiss button on any sign-in or promotional popup modal",
      );
      if (signInModal.data.length > 0) {
        await stagehand.act(signInModal.data[0]);
      }

      // 1. Dismiss cookie/modal popups if present (best-effort)
      const dismissObs = await stagehand.observe("Find any cookie consent accept or dismiss button");
      if (dismissObs.data.length > 0) {
        await stagehand.act(dismissObs.data[0]);
      }

      // 2. Fill destination and trigger search
      await stagehand.act(`Type "${destination}" into the destination search input`);
      await stagehand.act(`Select the typed destination in the dropdown options`);
      await stagehand.act(`Select check-in date ${checkIn} if date picker is open`);
      await stagehand.act(`Select check-out date ${checkOut} if date picker is open`);
      await stagehand.act(`Select guest as 2 adults`);
      await stagehand.act(`Click the search button`);

      console.log("URL before extract:", await page.url())

      // 3. Extract top 5 hotel options into strict Zod schema
      const extractResult = await stagehand.extract(
        "Extract the top 5 hotel listings with their name, price_per_night, rating, and amenities",
        HotelSearchResultSchema,
      );

      // const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      // await rl.question("Press Enter to close browser...");
      // rl.close();

      return extractResult.data;
    } finally {
      await stagehand.close();
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  (async () => {
    const result = await searchHotels("Paris", "20-12-2026", "25-12-2026");
    console.log(JSON.stringify(result, null, 2));

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    await rl.question("Press Enter to exit...");
    rl.close();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
