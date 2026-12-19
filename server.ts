import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  THAR_PLOTS,
  getMithiWeatherSnapshot,
  getModelDiagnostics,
  runMultimodalSimulation,
} from './server/mlEngine.ts';
import type { CropType, SimulationInput, SupportedLang } from './server/mlEngine.ts';
import { runTwoStepLeafTriage } from './server/geminiTriage.ts';
import { createRateLimiter, validateLeafImageUpload } from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_CROPS: CropType[] = ['Guar', 'Bajra', 'Sesame', 'Castor'];
const VALID_LANGS: SupportedLang[] = ['en', 'ur', 'sd'];

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  // Rate limiters to prevent spam / resource exhaustion
  const apiLimiter = createRateLimiter(90, 60_000);
  const triageLimiter = createRateLimiter(20, 60_000);
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'AgriSense Thar' });
  });

  app.get('/api/overview', async (_req, res) => {
    try {
      const weather = await getMithiWeatherSnapshot();
      const diagnostics = getModelDiagnostics();
      const plotSummaries = THAR_PLOTS.map((plot) => ({
        ...plot,
        simulation: runMultimodalSimulation({
          plotId: plot.id,
          crop: plot.crop,
          rainfall14d: plot.rainfall14d,
          soilMoisture30: plot.soilMoisture30,
          tempMax: plot.tempMax,
          ndviDelta7d: plot.ndviDelta7d,
          satMissing: plot.satMissing,
          soilMissing: plot.soilMissing,
          daysAfterSowing: plot.daysAfterSowing,
        }),
      }));

      res.json({
        weather,
        plots: plotSummaries,
        diagnostics,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load regional telemetry overview.' });
    }
  });

  app.post('/api/simulate', (req, res) => {
    try {
      const body = (req.body ?? {}) as Partial<SimulationInput>;
      const crop = VALID_CROPS.includes(body.crop as CropType)
        ? (body.crop as CropType)
        : 'Guar';

      const result = runMultimodalSimulation({
        plotId: typeof body.plotId === 'string' ? body.plotId : undefined,
        crop,
        rainfall14d: Number.isFinite(Number(body.rainfall14d)) ? Number(body.rainfall14d) : 20,
        soilMoisture30: Number.isFinite(Number(body.soilMoisture30)) ? Number(body.soilMoisture30) : 25,
        tempMax: Number.isFinite(Number(body.tempMax)) ? Number(body.tempMax) : 39,
        ndviDelta7d: body.ndviDelta7d !== undefined && Number.isFinite(Number(body.ndviDelta7d))
          ? Number(body.ndviDelta7d)
          : undefined,
        satMissing: Boolean(body.satMissing),
        soilMissing: Boolean(body.soilMissing),
        daysAfterSowing: Number.isFinite(Number(body.daysAfterSowing))
          ? Number(body.daysAfterSowing)
          : undefined,
      });

      res.json(result);
    } catch {
      res.status(400).json({ error: 'Invalid simulation parameters.' });
    }
  });

  app.post('/api/triage', triageLimiter, async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        imageDataUrl?: unknown;
        mimeType?: unknown;
        crop?: unknown;
        language?: unknown;
        plotId?: unknown;
        pixelStats?: unknown;
        sampleHint?: unknown;
      };

      const crop = VALID_CROPS.includes(body.crop as CropType)
        ? (body.crop as CropType)
        : 'Guar';
      const language = VALID_LANGS.includes(body.language as SupportedLang)
        ? (body.language as SupportedLang)
        : 'en';

      const [weather, validatedImage] = await Promise.all([
        getMithiWeatherSnapshot(),
        Promise.resolve(validateLeafImageUpload(body.imageDataUrl, body.mimeType)),
      ]);
      const matchingPlot =
        typeof body.plotId === 'string' && body.plotId !== 'regional'
          ? THAR_PLOTS.find((p) => p.id === body.plotId)
          : undefined;

      const rawStats = (body.pixelStats ?? null) as Record<string, unknown> | null;
      const pixelStats =
        rawStats && typeof rawStats === 'object'
          ? {
              greenRatio: Math.max(0, Math.min(1, Number(rawStats.greenRatio) || 0)),
              yellowChlorosisRatio: Math.max(0, Math.min(1, Number(rawStats.yellowChlorosisRatio) || 0)),
              brownNecrosisRatio: Math.max(0, Math.min(1, Number(rawStats.brownNecrosisRatio) || 0)),
              paleSpotRatio: Math.max(0, Math.min(1, Number(rawStats.paleSpotRatio) || 0)),
              meanBrightness: Math.max(0, Math.min(255, Number(rawStats.meanBrightness) || 128)),
              colorVariance: Math.max(0, Math.min(255, Number(rawStats.colorVariance) || 30)),
            }
          : undefined;

      const triageResult = await runTwoStepLeafTriage({
        image: validatedImage,
        crop,
        language,
        microclimate: matchingPlot
          ? {
              station: `${matchingPlot.taluka} (${matchingPlot.village})`,
              tempMaxC: matchingPlot.tempMax,
              rain7dMm: matchingPlot.rainfall14d,
              et0Mm: weather.recentEt0Mm,
              humidityPct: weather.recentHumidityPct,
              soilMoisture30Pct: matchingPlot.soilMoisture30,
              plotCode: matchingPlot.code,
            }
          : {
              station: weather.station,
              tempMaxC: weather.recentAvgMaxTempC,
              rain7dMm: weather.recent7dRainMm,
              et0Mm: weather.recentEt0Mm,
              humidityPct: weather.recentHumidityPct,
            },
        pixelStats,
        sampleHint: typeof body.sampleHint === 'string' ? body.sampleHint : undefined,
      });

      res.json(triageResult);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to analyze leaf image.';
      res.status(400).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriSense Thar server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
