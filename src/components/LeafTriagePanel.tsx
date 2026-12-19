import { useState, useRef } from 'react';
import {
  Upload,
  Sparkles,
  Copy,
  AlertTriangle,
  CheckCircle2,
  Leaf,
  Loader2,
  ShieldAlert,
  ScanSearch,
  MapPin,
} from 'lucide-react';
import type {
  CropType,
  ImagePixelStats,
  LeafTriageResponse,
  SupportedLang,
  TharPlotSummary,
  WeatherSnapshot,
} from '../types';
import { TRANSLATIONS } from '../i18n';

interface LeafTriagePanelProps {
  lang: SupportedLang;
  plotId?: string;
  plots?: TharPlotSummary[];
  weather?: WeatherSnapshot;
  onCopyText: (text: string) => void;
}

interface SamplePreset {
  id: 'pest_guar' | 'drought_bajra' | 'healthy_sesame' | 'nutrient_castor';
  crop: CropType;
  labelEn: string;
  labelUr: string;
  labelSd: string;
  hint: string;
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'pest_guar',
    crop: 'Guar',
    labelEn: 'Guar · Aphid & Whitefly Spots',
    labelUr: 'گوار · تیلے اور سفید دھبے',
    labelSd: 'گوار · تيلي ۽ پيلا داغ',
    hint: 'pest_aphid',
  },
  {
    id: 'drought_bajra',
    crop: 'Bajra',
    labelEn: 'Bajra · Severe Drought Scorch',
    labelUr: 'باجرہ · شدید خشکی اور جھلساؤ',
    labelSd: 'ٻاجھري · شديد سڪ ۽ سڙڻ',
    hint: 'severe_drought_blight',
  },
  {
    id: 'healthy_sesame',
    crop: 'Sesame',
    labelEn: 'Sesame · Healthy Green Leaf',
    labelUr: 'تل · صحت مند سبز پتا',
    labelSd: 'تر · صحتمند سائو پن',
    hint: 'healthy_leaf',
  },
  {
    id: 'nutrient_castor',
    crop: 'Castor',
    labelEn: 'Castor · Healthy Green Foliage',
    labelUr: 'ارنڈی · صحت مند پتے',
    labelSd: 'ارنڊي · صحتمند پن',
    hint: 'healthy_castor',
  },
];

function extractPixelStatsFromCanvas(canvas: HTMLCanvasElement): ImagePixelStats {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      greenRatio: 0.3,
      yellowChlorosisRatio: 0.1,
      brownNecrosisRatio: 0.05,
      paleSpotRatio: 0.03,
      meanBrightness: 128,
      colorVariance: 30,
    };
  }
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const step = Math.max(1, Math.floor(data.length / (4 * 4500)));

  let total = 0;
  let greenCount = 0;
  let yellowCount = 0;
  let brownCount = 0;
  let paleCount = 0;
  let lumSum = 0;
  let lumSqSum = 0;

  for (let i = 0; i < data.length; i += 4 * step) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lumSum += lum;
    lumSqSum += lum * lum;
    total += 1;

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

    if (g > r * 1.06 && g > b * 1.1 && g >= 55) {
      greenCount += 1;
    } else if (r > 130 && g > 115 && b < 115 && Math.abs(r - g) < 55 && sat > 0.22) {
      yellowCount += 1;
    } else if (r > 70 && r > g * 1.15 && g >= b && lum < 155 && sat > 0.2) {
      brownCount += 1;
    } else if (r > 195 && g > 195 && b > 170 && sat < 0.22) {
      paleCount += 1;
    }
  }

  const denom = Math.max(1, total);
  const meanBrightness = lumSum / denom;
  const variance = Math.max(0, lumSqSum / denom - meanBrightness * meanBrightness);

  return {
    greenRatio: +(greenCount / denom).toFixed(3),
    yellowChlorosisRatio: +(yellowCount / denom).toFixed(3),
    brownNecrosisRatio: +(brownCount / denom).toFixed(3),
    paleSpotRatio: +(paleCount / denom).toFixed(3),
    meanBrightness: +meanBrightness.toFixed(1),
    colorVariance: +Math.sqrt(variance).toFixed(1),
  };
}

function generateSampleLeaf(presetId: SamplePreset['id']): { dataUrl: string; pixelStats: ImagePixelStats } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: '',
      pixelStats: {
        greenRatio: 0.3,
        yellowChlorosisRatio: 0.1,
        brownNecrosisRatio: 0.05,
        paleSpotRatio: 0.03,
        meanBrightness: 128,
        colorVariance: 30,
      },
    };
  }

  ctx.fillStyle = '#dfd0b8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(139, 111, 71, 0.18)' : 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect((i * 73) % 512, (i * 137) % 384, 2, 2);
  }

  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(95, 325);
  ctx.quadraticCurveTo(180, 260, 250, 200);
  ctx.stroke();

  ctx.save();
  ctx.translate(265, 190);
  ctx.rotate(-0.42);
  ctx.beginPath();
  ctx.moveTo(-145, 0);
  ctx.quadraticCurveTo(0, -108, 155, 0);
  ctx.quadraticCurveTo(0, 108, -145, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-140, 0, 150, 0);
  if (presetId === 'healthy_sesame' || presetId === 'nutrient_castor') {
    grad.addColorStop(0, '#166534');
    grad.addColorStop(0.6, '#22c55e');
    grad.addColorStop(1, '#15803d');
  } else if (presetId === 'pest_guar') {
    grad.addColorStop(0, '#3f6212');
    grad.addColorStop(0.55, '#84cc16');
    grad.addColorStop(1, '#ca8a04');
  } else {
    grad.addColorStop(0, '#65a30d');
    grad.addColorStop(0.5, '#b45309');
    grad.addColorStop(1, '#78350f');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = presetId === 'drought_bajra' ? '#713f12' : '#14532d';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 249, 195, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-138, 0);
  ctx.lineTo(145, 0);
  ctx.stroke();
  for (let v = -95; v <= 95; v += 38) {
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(v, 0);
    ctx.lineTo(v + 28, -42);
    ctx.moveTo(v, 0);
    ctx.lineTo(v + 28, 42);
    ctx.stroke();
  }

  if (presetId === 'pest_guar') {
    for (let i = 0; i < 26; i++) {
      const px = -80 + ((i * 43) % 180);
      const py = -45 + ((i * 29) % 90);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
      ctx.beginPath();
      ctx.arc(px, py, 4 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(px + 2, py - 1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (presetId === 'drought_bajra') {
    for (let i = 0; i < 18; i++) {
      const px = -60 + ((i * 37) % 190);
      const py = (i % 2 === 0 ? 1 : -1) * (25 + (i % 4) * 10);
      ctx.fillStyle = 'rgba(120, 53, 15, 0.85)';
      ctx.beginPath();
      ctx.ellipse(px, py, 14, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    pixelStats: extractPixelStatsFromCanvas(canvas),
  };
}

async function compressImageAndExtractStats(
  file: File,
): Promise<{ dataUrl: string; pixelStats: ImagePixelStats }> {
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    throw new Error('Only JPG and PNG images are allowed.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image exceeds the 10 MB maximum file size limit.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = dataUrl;
  });

  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl,
      pixelStats: extractPixelStatsFromCanvas(canvas),
    };
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.88),
    pixelStats: extractPixelStatsFromCanvas(canvas),
  };
}

async function fetchTriageWithBackoff(payload: {
  imageDataUrl: string;
  crop: CropType;
  language: SupportedLang;
  plotId?: string;
  pixelStats?: ImagePixelStats;
  sampleHint?: string;
}): Promise<LeafTriageResponse> {
  let lastError = 'Triage request failed.';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const resp = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await resp.json()) as LeafTriageResponse & { error?: string };
      if (resp.ok) {
        return json;
      }
      lastError = json.error || `Server error (${resp.status})`;
      if (resp.status >= 400 && resp.status < 500 && resp.status !== 429) {
        throw new Error(lastError);
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : lastError;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
      }
    }
  }
  throw new Error(lastError);
}

export default function LeafTriagePanel({
  lang,
  plotId,
  plots,
  weather,
  onCopyText,
}: LeafTriagePanelProps) {
  const t = TRANSLATIONS[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [crop, setCrop] = useState<CropType>('Guar');
  const [zoneId, setZoneId] = useState<string>(plotId || 'regional');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [pixelStats, setPixelStats] = useState<ImagePixelStats | undefined>(undefined);
  const [sampleHint, setSampleHint] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<LeafTriageResponse | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const { dataUrl, pixelStats: stats } = await compressImageAndExtractStats(file);
      setPreviewUrl(dataUrl);
      setPixelStats(stats);
      setSampleHint(undefined);
      setResult(null);
      // Automatically run triage on newly uploaded image so user immediately sees fresh image-specific analysis
      void handleRunTriage(dataUrl, crop, stats, undefined);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleRunTriage = async (
    overrideUrl?: string,
    overrideCrop?: CropType,
    overrideStats?: ImagePixelStats,
    overrideHint?: string,
  ) => {
    const imgData = overrideUrl ?? previewUrl;
    const targetCrop = overrideCrop ?? crop;
    const targetStats = overrideStats ?? pixelStats;
    const targetHint = overrideUrl ? overrideHint : (overrideHint ?? sampleHint);

    if (!imgData) {
      setErrorMsg('Please upload a leaf photo or select one of the built-in sample leaves first.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchTriageWithBackoff({
        imageDataUrl: imgData,
        crop: targetCrop,
        language: lang,
        plotId: zoneId,
        pixelStats: targetStats,
        sampleHint: targetHint,
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete leaf triage.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSample = (preset: SamplePreset) => {
    const { dataUrl, pixelStats: stats } = generateSampleLeaf(preset.id);
    setCrop(preset.crop);
    setPreviewUrl(dataUrl);
    setPixelStats(stats);
    setSampleHint(preset.hint);
    setResult(null);
    void handleRunTriage(dataUrl, preset.crop, stats, preset.hint);
  };

  const severityTone = (sev: LeafTriageResponse['diagnostic']['severity']) => {
    switch (sev) {
      case 'Severe':
      case 'High':
        return 'bg-red-50 text-red-800 border-red-200';
      case 'Moderate':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
  };

  const engineLabel = (engine: LeafTriageResponse['engine']) => {
    if (engine === 'gemini_2_step_agentic') return 'Gemini Multimodal Vision';
    if (engine === 'openrouter_2_step_agentic') return 'OpenRouter Free Vision';
    return 'Pixel-Agronomic Offline Engine';
  };

  const selectedZonePlot = plots?.find((p) => p.id === zoneId);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.triageTitle}</h2>
            <p className="text-sm text-slate-600 mt-0.5">{t.triageSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label htmlFor="triage-zone-select" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                Thar / Parkar Zone:
              </label>
              <select
                id="triage-zone-select"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="bg-stone-50 border border-slate-300 text-slate-900 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="regional">Whole Tharparkar (Thar + Parkar Regional Avg)</option>
                {plots?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.taluka} ({p.village})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="triage-crop-select" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                {t.triageCropLabel}:
              </label>
              <select
                id="triage-crop-select"
                value={crop}
                onChange={(e) => setCrop(e.target.value as CropType)}
                className="bg-stone-50 border border-slate-300 text-slate-900 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {(['Guar', 'Bajra', 'Sesame', 'Castor'] as CropType[]).map((c) => (
                  <option key={c} value={c}>
                    {t.crops[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {weather && (
          <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
            <span className="font-semibold inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              {t.triageMicroclimateLabel}:
            </span>
            <span className="font-mono tabular-nums text-emerald-900">
              {selectedZonePlot
                ? `${selectedZonePlot.taluka} (${selectedZonePlot.village}) · ${selectedZonePlot.tempMax}°C · ${selectedZonePlot.rainfall14d}mm 14d Rain · ${selectedZonePlot.soilMoisture30}% Soil VWC`
                : `Whole Tharparkar (Thar + Parkar) · Avg ${weather.recentAvgMaxTempC}°C (Peak ${weather.recentMaxTempC}°C) · Avg ${weather.recent7dRainMm}mm 7d Rain · ET₀ ${weather.recentEt0Mm}mm/d`}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
          {/* Left column: Upload & Demo Presets */}
          <div className="lg:col-span-5 space-y-4">
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFileChange(e.dataTransfer.files?.[0]);
              }}
              className="border-2 border-dashed border-emerald-700/30 hover:border-emerald-700 bg-stone-50/80 rounded-xl p-5 text-center cursor-pointer transition flex flex-col items-center justify-center min-h-[220px]"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => void handleFileChange(e.target.files?.[0])}
              />
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected crop leaf preview"
                  className="max-h-48 rounded-lg object-contain border border-slate-200 mb-3"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
              )}
              <p className="text-sm font-semibold text-slate-900">{t.triageUploadTitle}</p>
              <p className="text-xs text-slate-500 mt-1">{t.triageUploadHint}</p>
            </div>

            {pixelStats && (
              <div className="rounded-xl border border-slate-200 bg-stone-50 px-3.5 py-2.5 text-[11px] font-mono text-slate-600 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                <span>Green: {Math.round(pixelStats.greenRatio * 100)}%</span>
                <span>Yellow: {Math.round(pixelStats.yellowChlorosisRatio * 100)}%</span>
                <span>Brown: {Math.round(pixelStats.brownNecrosisRatio * 100)}%</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading || !previewUrl}
              onClick={() => void handleRunTriage()}
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold px-4 py-3 rounded-xl transition cursor-pointer whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? t.triageAnalyzing : t.triageAnalyzeBtn}
            </button>

            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                {t.triageSamplesTitle}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleSelectSample(preset)}
                    className="flex items-center justify-between gap-2 text-start px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50/60 hover:border-emerald-300 transition text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-emerald-700 shrink-0" />
                      {lang === 'ur' ? preset.labelUr : lang === 'sd' ? preset.labelSd : preset.labelEn}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 shrink-0">{preset.crop}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: 2-Step Agentic Results */}
          <div className="lg:col-span-7">
            {errorMsg && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {!result && !loading && (
              <div className="h-full min-h-[320px] rounded-xl border border-slate-200 bg-stone-50/60 p-6 flex flex-col items-center justify-center text-center">
                <Sparkles className="w-8 h-8 text-emerald-700 mb-3" />
                <p className="text-sm font-semibold text-slate-800">{t.triageStep1}</p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">{t.triageSubtitle}</p>
              </div>
            )}

            {loading && (
              <div className="h-full min-h-[320px] rounded-xl border border-slate-200 bg-white p-6 flex flex-col items-center justify-center text-center gap-3">
                <Loader2 className="w-8 h-8 text-emerald-700 animate-spin" />
                <p className="text-sm font-semibold text-slate-800">{t.triageAnalyzing}</p>
              </div>
            )}

            {result && !loading && (
              <div className="space-y-4">
                {/* Step 1: Diagnostic Agent + Crop Verification Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                      {t.triageStep1}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {engineLabel(result.engine)} · {result.diagnostic.category}
                    </span>
                  </div>

                  {/* Crop Verification Banner */}
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-start gap-2.5 ${
                      !result.diagnostic.is_valid_crop_leaf
                        ? 'bg-red-50 border-red-200 text-red-900'
                        : result.diagnostic.crop_match
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    <ScanSearch className="w-4 h-4 mt-0.5 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="font-bold">
                        Detected Crop: {result.diagnostic.detected_crop} · Selected: {result.crop}{' '}
                        {result.diagnostic.is_valid_crop_leaf
                          ? result.diagnostic.crop_match
                            ? '(Verified Match)'
                            : '(Crop Mismatch Detected)'
                          : '(Non-Leaf / Unclear Image)'}
                      </p>
                      <p className="leading-relaxed">{result.diagnostic.crop_verification_note}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-bold text-slate-900">{result.diagnostic.issue_name}</h3>
                    <span
                      className={`px-2.5 py-1 rounded-md border text-xs font-bold ${severityTone(result.diagnostic.severity)}`}
                    >
                      {result.diagnostic.severity}
                    </span>
                  </div>

                  {/* Visual Confidence Score Meter */}
                  <div className="rounded-lg bg-stone-50 border border-slate-200 px-3.5 py-2.5">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700">Prediction Confidence Score</span>
                      <span className="font-mono font-bold text-emerald-800 tabular-nums">
                        {result.diagnostic.confidence}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          result.diagnostic.confidence >= 75
                            ? 'bg-emerald-600'
                            : result.diagnostic.confidence >= 55
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${result.diagnostic.confidence}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{result.diagnostic.cause}</p>

                  {result.diagnostic.drought_vs_pest_note && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
                      <p className="font-bold uppercase tracking-wider text-amber-900 mb-0.5">
                        {t.triageDisambiguationTitle}
                      </p>
                      <p className="leading-relaxed">{result.diagnostic.drought_vs_pest_note}</p>
                    </div>
                  )}

                  {result.diagnostic.symptoms_observed.length > 0 && (
                    <ul className="flex flex-wrap gap-2 pt-1 text-xs text-slate-600">
                      {result.diagnostic.symptoms_observed.map((sym, idx) => (
                        <li key={idx} className="bg-slate-100 px-2.5 py-1 rounded-md">
                          • {sym}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Step 2: Advisory / Escalation Agent Card */}
                <div className="rounded-xl border border-slate-200 bg-stone-50/70 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                      {t.triageStep2}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {result.advisory.mode === 'extension_escalation'
                        ? 'Extension Escalation'
                        : 'Low-Cost Organic Advisory'}
                    </span>
                  </div>

                  {result.advisory.escalation_alert && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-900 flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-red-800 mb-1">
                          {t.triageEscalation}
                        </p>
                        <p className="leading-relaxed">{result.advisory.escalation_alert}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      {t.triageRemedies}
                    </p>
                    <ol className="space-y-2">
                      {result.advisory.remedies.map((rem, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-800"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                          <span>{rem}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-slate-500">{result.disclaimer}</p>
                    <button
                      type="button"
                      onClick={() => onCopyText(result.advisory.whatsapp_alert)}
                      className="inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {t.triageCopyWhatsapp}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
