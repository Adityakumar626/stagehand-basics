import "dotenv/config";
import * as http from "node:http";
import { z } from "zod/v4";
import { searchHotels } from "./travel_agent.js";

const RequestSchema = z.object({
  destination: z.string().min(1),
  checkIn: z.string().min(1),
  checkOut: z.string().min(1),
});

let isBusy = false;

const server = http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/scrape/hotels") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  if (isBusy) {
    res.writeHead(429, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Browser worker busy, retry shortly" }));
    return;
  }

  let body = "";
  for await (const chunk of req) {
    body += chunk;
  }

  try {
    const parsed = RequestSchema.parse(JSON.parse(body));
    isBusy = true;
    const result = await searchHotels(parsed.destination, parsed.checkIn, parsed.checkOut);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result));
  } catch (err) {
    const status = err instanceof z.ZodError ? 400 : 500;
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  } finally {
    isBusy = false;
  }
});

const PORT = Number(process.env.PORT ?? 4100);
server.listen(PORT, () => {
  console.log(`Stagehand hotel tool server listening on http://localhost:${PORT}/scrape/hotels`);
});
