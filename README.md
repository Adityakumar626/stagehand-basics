# stagehand-lab

Traditional browser automation relies on brittle CSS or XPath selectors that break whenever a site's markup, class names, or layout changes. **stagehand-lab** is a hands-on TypeScript engineering lab exploring **semantic browser grounding** with **Stagehand** (`@browserbasehq/stagehand` v4.5.0), **Playwright**, **Zod**, and local Chromium over CDP.

Rather than treating AI browser automation as a black box, this repository breaks down how Stagehand sits on top of Playwright—from single-step element grounding and multimodal trade-offs to bounded agent loops and a concurrency-guarded HTTP microservice.

---

## Architecture

Stagehand does **not** replace Playwright; it acts as a semantic grounding and structured-extraction layer above Playwright's deterministic CDP execution engine:

```mermaid
flowchart LR
    A["Orchestrator / HTTP Client<br>(server.ts)"] --> B["Stagehand v4.5.0"]
    B --> C["observe(): AXTree -> LLM -> Ephemeral XPath"]
    B --> D["act(): Deterministic Playwright Execution"]
    B --> E["extract(): Zod-Validated JSON"]
    C --> F["Local Chromium (CDP)"]
    D --> F
    E --> F
```

- **`observe(instruction)`**: Serializes the live Accessibility Tree, asks the LLM to select matching elements, and resolves them to ephemeral XPath handles (`ObserveResult`).
- **`act(observeResult | instruction)`**: Executes a grounded `ObserveResult` deterministically via Playwright (**0 extra LLM tokens**), or runs `observe + act` from a natural-language string.
- **`extract(instruction, ZodSchema)`**: Extracts structured, type-safe JSON from the live page validated against a Zod schema.

---

## Learning Roadmap

The `src/` directory is structured as a progressive 7-part engineering journey:

| # | File | What It Demonstrates | Concept Taught | Key Takeaway |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `src/01-observe.ts` | Inspecting `ObserveResult` (`selector`, `description`, `method`, `arguments`) | Accessibility Tree grounding & XPath resolution | Grounded XPaths are ephemeral handles for the *current* DOM—never hardcode them across deploys |
| 2 | `src/02-act-extract.ts` | `Observe → Act → Verify` loop with `BookDetailSchema` | Deterministic `act(ObserveResult)` + Zod extraction | Passing `ObserveResult` to `act()` skips the second LLM call; `page.url()` is async in `localBrowser` |
| 3 | `src/03-grounding-compare.ts` | Side-by-side timing of Playwright XPath vs. `stagehand.observe()` | Deterministic vs. semantic grounding | Playwright is ~2–5ms at 0 tokens but brittle to text/DOM drift; Stagehand adapts semantically at ~2–3s and ~6k tokens |
| 4 | `src/04-agent-loop.ts` | Multi-step navigation with `maxSteps` and URL checks | Bounded orchestration & post-condition verification | Stagehand handles single-step grounding; your orchestrator owns loop bounds and state verification |
| 5 | `src/05-multimodal.ts` | Capturing `page.screenshot()` before and after DOM actions | DOM/AXTree blind spots vs. Vision | AXTree grounding cannot see `<canvas>`, unlabeled `<svg>` icons, or `z-index` modal occlusion |
| 6 | `src/06-reliability-eval.ts` | Multi-trial benchmark comparing Playwright vs. Stagehand | Reliability, latency, and success-rate evaluation | Probabilistic automation requires measuring p50/p95 latency, token cost, and schema-valid success rate |
| 7 | `src/07-self-correcting-agent.ts` | Recovering from an empty `observe()` via fallback instructions | Self-correcting agent loops | Empty observations should trigger fallback/re-observe paths instead of crashing the run |

---

## Technical Insights

- **Reuse `ObserveResult` to eliminate redundant LLM calls**: In observed runs on `books.toscrape.com`, `observe()` used ~6,409–6,411 prompt tokens (~2.1–3.5s), while `act(observeResult)` executed deterministically via Playwright with **0 LLM tokens** (`extract()` used ~1,481 prompt tokens / ~3.1s). *(Observed results on a single-page catalog; token counts vary with DOM size.)*
- **Deterministic vs. semantic grounding**: Use Playwright locators for stable, known flows (~2–5ms, 0 tokens) and Stagehand `observe()`/`act()` where resilience to UI drift matters.
- **AXTree & DOM limitations**: Accessibility-tree serialization is blind to `<canvas>`/WebGL, unlabeled icon buttons, and visual `z-index` occlusion—scenarios where screenshot-based vision verification becomes necessary.
- **Orchestrator responsibilities**: Bounded execution (`maxSteps`), URL/DOM post-condition verification, fallback retries, and browser concurrency control belong in your orchestrator, not inside Stagehand.

---

## Real-World Application: Hotel-Search Microservice

`src/travel_agent.ts` and `src/server.ts` wrap Stagehand into a standalone, concurrency-guarded HTTP tool:

- **Workflow (`src/travel_agent.ts`)**: `searchHotels(destination, checkIn, checkOut)` launches local Chromium, dismisses sign-in/cookie modals via `observe()` + `act()`, fills search inputs, and extracts top results into `HotelSearchResultSchema` (`name`, `price_per_night`, `rating`, `amenities`).
- **HTTP Interface (`src/server.ts`)**: Exposes `POST /scrape/hotels` with Zod request validation (`400` on invalid input) and a single-flight `isBusy` mutex (`429` when a browser run is already active) to prevent concurrent requests from spawning multiple Chromium instances.

### Sample Request

```bash
curl -X POST http://localhost:4100/scrape/hotels \
  -H "Content-Type: application/json" \
  -d '{"destination":"Paris","checkIn":"2026-12-23","checkOut":"2026-12-28"}'
```

### Sample Response (`200 OK`)

```json
{
  "hotels": [
    {
      "name": "Example Hotel Paris",
      "price_per_night": "€180",
      "rating": "8.7",
      "amenities": ["Free WiFi", "Breakfast included"]
    }
  ]
}
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- An API key for one of Stagehand's supported providers (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY`)

### Installation

```bash
npm install
npx playwright install chromium
cp .env.example .env
# Add your API key (e.g. GEMINI_API_KEY=...) to .env
```

### Running Experiments & Server

```bash
# Run any of the 7 experiments
npx tsx src/01-observe.ts

# Run the hotel-search workflow directly
npx tsx src/travel_agent.ts

# Start the HTTP tool server (default port 4100)
npx tsx src/server.ts
```
