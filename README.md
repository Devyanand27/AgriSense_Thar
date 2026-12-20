# AgriSense Thar

Multimodal Crop Stress, Yield Forecast & Gemini-Powered Crop Leaf Triage for smallholder farmers in **Tharparkar, Sindh (Mithi / Umerkot)**.

## Team Members
- **Duropati Rathi** — Team Leader
- **Devya Nand**
- **Dr.Qurat ul ain Shaheen**
- **Priya Nand**

## Key Capabilities
1. **Multimodal Stress & Yield Engine (`server/mlEngine.ts`):**
   - Fuses satellite vegetation (`SAVI` with `L = 0.5` for arid sandy soil + `NDVI` velocity), simulated IoT root-zone soil moisture (`15cm` & `30cm`), and local weather (`Open-Meteo` live grid with offline climatology cache) for **Guar, Bajra, Sesame, and Castor**.
   - L2-regularized multimodal classifier and conformal Ridge regressor trained on **plot-disjoint and season-disjoint splits** (2018–2025) with explicit overfitting/underfitting audit and graceful degradation under cloud gaps or sensor dropouts.
2. **2-Step Agentic Crop Leaf Triage (`server/geminiTriage.ts`):**
   - **Step 1 (Diagnostic Agent):** Server-side Gemini multimodal vision (`@google/genai`, `ai.interactions.create`) outputs structured JSON (`issue_name`, `category`, `severity`, `confidence`, `cause`, `symptoms_observed`).
   - **Step 2 (Advisory / Escalation Agent):** Generates 3 low-cost organic remedies + WhatsApp alert for Low/Moderate severity, or triggers an extension-worker escalation alert for High/Severe cases.
3. **Multilingual & RTL Interface (`English`, `اردو`, `سنڌي`):**
   - Full UI and AI output switching with dynamic `ltr` / `rtl` layout and 1-tap WhatsApp alert copying.

## Environment Variables (`.env.example`)
- `OPENROUTER_API_KEY` *(optional)*: Free-tier OpenRouter vision key (defaults to `google/gemma-3-27b-it:free`) for local or Render deployments.
- `GEMINI_API_KEY` *(optional)*: Server-side Gemini API key (automatically injected in AI Studio).
- If neither AI key is provided, Crop Leaf Triage automatically uses the built-in offline agronomic triage engine so demos never fail.
- `WEATHER_PROVIDER=open_meteo` (keyless by default) and optional `WEATHER_API_KEY`.
- `APP_URL`: Application base URL.

## Running Locally
```bash
npm install
npm run dev
```

## Honest Data Disclosure
Historical Mithi meteorological patterns anchor to Open-Meteo; parcel-level vegetation indices, IoT volumetric soil moisture curves, and harvest yields are physics-calibrated arid-soil proxies intended for field crop-cut validation and transfer learning.
