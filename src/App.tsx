import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Copy,
  Droplets,
  Leaf,
  MapPin,
  RotateCcw,
  Sprout,
  Sun,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import MultimodalChart from './components/MultimodalChart';
import LeafTriagePanel from './components/LeafTriagePanel';
import ModelAuditPanel from './components/ModelAuditPanel';
import PrdAndSlidesPanel from './components/PrdAndSlidesPanel';
import { TRANSLATIONS } from './i18n';
import type {
  OverviewPayload,
  SimulationResult,
  StressClass,
  SupportedLang,
  TharPlotSummary,
} from './types';

type ActiveTab = 'telemetry' | 'triage' | 'audit' | 'prdSlides';

export default function App() {
  const [lang, setLang] = useState<SupportedLang>('en');
  const [activeTab, setActiveTab] = useState<ActiveTab>('telemetry');
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [selectedPlotId, setSelectedPlotId] = useState<string>('plotC');
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // What-if simulator controls
  const [simRainfall, setSimRainfall] = useState<number>(8);
  const [simMoisture, setSimMoisture] = useState<number>(18);
  const [simTemp, setSimTemp] = useState<number>(43.5);
  const [satMissing, setSatMissing] = useState<boolean>(false);
  const [soilMissing, setSoilMissing] = useState<boolean>(false);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);

  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ur' || lang === 'sd';

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [isRtl, lang]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const resp = await fetch('/api/overview');
        if (!resp.ok) throw new Error('Overview fetch failed');
        const data = (await resp.json()) as OverviewPayload;
        if (!active) return;
        setOverview(data);
        const initialPlot = data.plots.find((p) => p.id === 'plotD') ?? data.plots[0];
        if (initialPlot) {
          setSelectedPlotId(initialPlot.id);
          setSimRainfall(initialPlot.rainfall14d);
          setSimMoisture(initialPlot.soilMoisture30);
          setSimTemp(initialPlot.tempMax);
          setSatMissing(initialPlot.satMissing);
          setSoilMissing(initialPlot.soilMissing);
          setSimResult(initialPlot.simulation);
        }
      } catch {
        // Keep loading false
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const currentPlot: TharPlotSummary | undefined = overview?.plots.find((p) => p.id === selectedPlotId);

  const triggerSimulation = async (params: {
    plot: TharPlotSummary;
    rainfall14d: number;
    soilMoisture30: number;
    tempMax: number;
    satMissing: boolean;
    soilMissing: boolean;
  }) => {
    try {
      const resp = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plotId: params.plot.id,
          crop: params.plot.crop,
          rainfall14d: params.rainfall14d,
          soilMoisture30: params.soilMoisture30,
          tempMax: params.tempMax,
          satMissing: params.satMissing,
          soilMissing: params.soilMissing,
          daysAfterSowing: params.plot.daysAfterSowing,
        }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as SimulationResult;
        setSimResult(json);
      }
    } catch {
      // Retain existing result if network hiccups
    }
  };

  const handleSelectPlot = (plotId: string) => {
    const plot = overview?.plots.find((p) => p.id === plotId);
    if (!plot) return;
    setSelectedPlotId(plot.id);
    setSimRainfall(plot.rainfall14d);
    setSimMoisture(plot.soilMoisture30);
    setSimTemp(plot.tempMax);
    setSatMissing(plot.satMissing);
    setSoilMissing(plot.soilMissing);
    setSimResult(plot.simulation);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handleCopyText = (text: string) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      showToast(t.copiedToast);
    } catch {
      showToast('Copy failed — please select text manually.');
    }
    document.body.removeChild(area);
  };

  const stressStyle = (cls: StressClass) => {
    switch (cls) {
      case 'Severe Drought Stress':
        return {
          badge: 'bg-red-50 text-red-800 border-red-200',
          bar: 'bg-red-600',
          cardBg: 'bg-red-700/90 border-red-200',
        };
      case 'Suspected Pest Anomaly':
        return {
          badge: 'bg-orange-50 text-orange-800 border-orange-200',
          bar: 'bg-orange-500',
          cardBg: 'bg-orange-600/90 border-orange-200',
        };
      case 'Mild Drought Risk':
        return {
          badge: 'bg-amber-50 text-amber-800 border-amber-200',
          bar: 'bg-amber-500',
          cardBg: 'bg-amber-600/90 border-amber-100',
        };
      default:
        return {
          badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          bar: 'bg-emerald-600',
          cardBg: 'bg-emerald-700/90 border-emerald-200',
        };
    }
  };

  const activeSim = simResult ?? currentPlot?.simulation;
  const activeStyle = activeSim ? stressStyle(activeSim.stressClass) : stressStyle('Healthy');

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col bg-[#faf9f6] text-slate-900">
      {/* Toast feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg border border-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Navigation Bar (3 clean zones) */}
      <header className="bg-emerald-950 text-white border-b border-emerald-900 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Zone 1: Brand + Location Context */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-amber-500 flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
                {t.appName}
              </h1>
              <p className="text-xs text-emerald-200/85">{t.appSubtitle}</p>
            </div>
          </div>

          {/* Zone 2: Section Switcher */}
          <nav className="flex items-center gap-1 bg-emerald-900/70 p-1 rounded-xl border border-emerald-800 self-start lg:self-auto">
            {(
              [
                ['telemetry', t.navTelemetry],
                ['triage', t.navTriage],
                ['audit', t.navAudit],
                ['prdSlides', t.navPrdSlides],
              ] as Array<[ActiveTab, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tabId
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-100 hover:bg-emerald-800/70'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Language Switch (EN / UR / SD) + Plot Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex items-center bg-emerald-900/80 border border-emerald-800 rounded-xl p-0.5"
              role="group"
              aria-label="Language switch"
            >
              {(
                [
                  ['en', 'EN'],
                  ['ur', 'اردو'],
                  ['sd', 'سنڌي'],
                ] as Array<[SupportedLang, string]>
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    lang === code ? 'bg-amber-400 text-emerald-950' : 'text-emerald-100 hover:bg-emerald-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {overview && activeTab === 'telemetry' && (
              <select
                aria-label={t.plotSelectorLabel}
                value={selectedPlotId}
                onChange={(e) => handleSelectPlot(e.target.value)}
                className="bg-emerald-900 text-white text-xs font-semibold rounded-xl border border-emerald-700 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
              >
                {overview.plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {t.crops[p.crop]} ({p.village})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        )}

        {!loading && overview && activeTab === 'telemetry' && currentPlot && activeSim && (
          <>
            {/* Whole Tharparkar (Thar + Parkar) Regional Weather Coverage */}
            <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    {overview.weather.station}
                  </span>
                  <span className="text-slate-500">· Active Zone: {currentPlot.taluka} ({currentPlot.coords})</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-slate-700">
                  <span>Regional Avg Temp: {overview.weather.recentAvgMaxTempC}°C (Peak {overview.weather.recentMaxTempC}°C)</span>
                  <span>7d Rain: {overview.weather.recent7dRainMm}mm ({overview.weather.recentMinRain7dMm}–{overview.weather.recentMaxRain7dMm}mm)</span>
                  <span>ET₀: {overview.weather.recentEt0Mm} mm/d</span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {overview.weather.subRegions.map((sr) => (
                  <div
                    key={sr.name}
                    className="rounded-xl border border-slate-200 bg-stone-50/80 px-3 py-2 text-xs"
                  >
                    <p className="font-bold text-slate-800 truncate">{sr.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{sr.areaLabel}</p>
                    <p className="font-mono text-[11px] text-emerald-800 mt-1 tabular-nums">
                      {sr.recentMaxTempC}°C · {sr.recent7dRainMm}mm · {sr.recentHumidityPct}% RH
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 4 KPI Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* KPI 1: Stress Class */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t.kpiStressTitle}
                  </span>
                  <AlertTriangle className="w-4 h-4 text-slate-400" />
                </div>
                <div className="mt-3">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-lg text-sm font-bold border ${activeStyle.badge}`}
                  >
                    {t.stress[activeSim.stressClass]}
                  </span>
                  <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                    {t.crops[currentPlot.crop]} · DAS {currentPlot.daysAfterSowing}d
                  </p>
                </div>
              </div>

              {/* KPI 2: Forecasted Yield + 80% Conformal Interval */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t.kpiYieldTitle}
                  </span>
                  <TrendingUp className="w-4 h-4 text-amber-700" />
                </div>
                <div className="mt-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {activeSim.predictedYieldKgHa.toLocaleString()}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">kg/ha</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 font-mono tabular-nums">
                    {t.kpiYieldInterval}: {activeSim.yieldIntervalLow}–{activeSim.yieldIntervalHigh} kg/ha
                  </p>
                </div>
              </div>

              {/* KPI 3: Soil Moisture */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t.kpiMoistureTitle}
                  </span>
                  <Droplets className="w-4 h-4 text-sky-600" />
                </div>
                <div className="mt-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {soilMissing ? 'N/A' : simMoisture}
                    </span>
                    {!soilMissing && <span className="text-sm font-semibold text-slate-500">% VWC</span>}
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 mt-2.5 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all ${activeStyle.bar}`}
                      style={{ width: `${soilMissing ? 0 : Math.min(100, simMoisture)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* KPI 4: Satellite SAVI */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t.kpiSaviTitle}
                  </span>
                  <Leaf className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="mt-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {satMissing ? 'Cloud' : activeSim.estimatedSavi.toFixed(2)}
                    </span>
                    {!satMissing && (
                      <span className="text-xs font-mono text-slate-500">
                        (NDVI {activeSim.estimatedNdvi.toFixed(2)})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5">{t.kpiSaviSub}</p>
                </div>
              </div>
            </section>

            {/* Row 2: Plot Map Grid + 14-Day Multimodal Chart */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Interactive Smallholder Plot Grid */}
              <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.mapTitle}</h2>
                    <p className="text-xs text-slate-500">{t.mapSubtitle}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg whitespace-nowrap">
                    {t.mapSector}
                  </span>
                </div>

                <div className="satellite-bg rounded-xl p-3.5 border border-amber-900/20 flex-1 flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-2 gap-2">
                    {overview.plots.map((plot) => {
                      const st = stressStyle(plot.simulation.stressClass);
                      const selected = plot.id === selectedPlotId;
                      return (
                        <button
                          key={plot.id}
                          type="button"
                          onClick={() => handleSelectPlot(plot.id)}
                          className={`text-start rounded-xl p-2.5 border text-white transition cursor-pointer flex flex-col justify-between min-h-[76px] ${st.cardBg} ${
                            selected ? 'ring-3 ring-white shadow-md scale-[1.01]' : 'opacity-90 hover:opacity-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span className="font-bold text-xs truncate">{plot.taluka}</span>
                            <span className="text-[10px] font-mono bg-black/25 px-1.5 py-0.5 rounded shrink-0">
                              {plot.crop}
                            </span>
                          </div>
                          <p className="text-[11px] text-white/90 truncate mt-1">
                            {plot.village} · {t.stress[plot.simulation.stressClass]}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 bg-white/85 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-700" />
                      {t.stress.Healthy}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                      {t.stress['Mild Drought Risk']}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                      {t.stress['Suspected Pest Anomaly']}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-700" />
                      {t.stress['Severe Drought Stress']}
                    </span>
                  </div>
                </div>
              </div>

              {/* 14-Day Multimodal Fusion SVG Chart */}
              <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.chartTitle}</h2>
                    <p className="text-xs text-slate-500">{t.chartSubtitle}</p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg self-start">
                    {currentPlot.code} · {currentPlot.soilTexture}
                  </span>
                </div>

                <MultimodalChart history={currentPlot.history} />

                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Sentinel-2 SAVI/NDVI · Simulated IoT Probe (30cm) · Open-Meteo</span>
                  <span className="font-semibold text-emerald-700">{t.chartEarlyLead}</span>
                </div>
              </div>
            </section>

            {/* Row 3: Scenario Simulator + Actionable Advisory */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Scenario Simulator & Resilience Controls */}
              <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h2 className="text-base font-bold text-slate-900">{t.simTitle}</h2>
                    <button
                      type="button"
                      onClick={() => handleSelectPlot(currentPlot.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t.simReset}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">{t.simSubtitle}</p>

                  <div className="space-y-4">
                    {/* Rainfall Slider */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <label htmlFor="sim-rain" className="text-slate-700">
                          {t.simRainfall}
                        </label>
                        <span className="font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded tabular-nums">
                          {simRainfall} mm
                        </span>
                      </div>
                      <input
                        id="sim-rain"
                        type="range"
                        min={0}
                        max={120}
                        value={simRainfall}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setSimRainfall(v);
                          void triggerSimulation({
                            plot: currentPlot,
                            rainfall14d: v,
                            soilMoisture30: simMoisture,
                            tempMax: simTemp,
                            satMissing,
                            soilMissing,
                          });
                        }}
                        className="ag-slider"
                      />
                    </div>

                    {/* Soil Moisture Slider */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <label htmlFor="sim-moisture" className="text-slate-700">
                          {t.simMoisture}
                        </label>
                        <span className="font-mono text-sky-800 bg-sky-50 px-2 py-0.5 rounded tabular-nums">
                          {simMoisture}%
                        </span>
                      </div>
                      <input
                        id="sim-moisture"
                        type="range"
                        min={6}
                        max={65}
                        value={simMoisture}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setSimMoisture(v);
                          void triggerSimulation({
                            plot: currentPlot,
                            rainfall14d: simRainfall,
                            soilMoisture30: v,
                            tempMax: simTemp,
                            satMissing,
                            soilMissing,
                          });
                        }}
                        className="ag-slider"
                      />
                    </div>

                    {/* Max Temp Slider */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <label htmlFor="sim-temp" className="text-slate-700">
                          {t.simTemp}
                        </label>
                        <span className="font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded tabular-nums">
                          {simTemp}°C
                        </span>
                      </div>
                      <input
                        id="sim-temp"
                        type="range"
                        min={26}
                        max={49}
                        step={0.5}
                        value={simTemp}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setSimTemp(v);
                          void triggerSimulation({
                            plot: currentPlot,
                            rainfall14d: simRainfall,
                            soilMoisture30: simMoisture,
                            tempMax: v,
                            satMissing,
                            soilMissing,
                          });
                        }}
                        className="ag-slider"
                      />
                    </div>

                    {/* Missing Modality Resilience Toggles */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !satMissing;
                          setSatMissing(next);
                          void triggerSimulation({
                            plot: currentPlot,
                            rainfall14d: simRainfall,
                            soilMoisture30: simMoisture,
                            tempMax: simTemp,
                            satMissing: next,
                            soilMissing,
                          });
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          satMissing
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-stone-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <CloudOff className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-start">{t.simCloudMask}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !soilMissing;
                          setSoilMissing(next);
                          void triggerSimulation({
                            plot: currentPlot,
                            rainfall14d: simRainfall,
                            soilMoisture30: simMoisture,
                            tempMax: simTemp,
                            satMissing,
                            soilMissing: next,
                          });
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          soilMissing
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-stone-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <WifiOff className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-start">{t.simSensorDropout}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Confidence Bar */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700">{t.simConfidence}</span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums">
                      {activeSim.confidencePct}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-2 rounded-full bg-emerald-700 transition-all"
                      style={{ width: `${activeSim.confidencePct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Explainable Drivers + Localized SMS/WhatsApp Advisory */}
              <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t.advisoryTitle}</h2>
                    <p className="text-xs text-slate-500">{t.advisorySubtitle}</p>
                  </div>

                  {/* Top Explainable Drivers */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {t.driversTitle}
                    </p>
                    {activeSim.topDrivers.map((drv, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-stone-50/70 px-3 py-2 text-xs"
                      >
                        <Sun
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                            drv.direction === 'negative' ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        />
                        <div>
                          <span className="font-bold text-slate-800">{drv.feature}: </span>
                          <span className="text-slate-600">{drv.impact}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* WhatsApp / SMS Localized Bubble */}
                  <div className="bg-[#efeae2] rounded-xl p-4 border border-amber-900/10 space-y-3">
                    <div className="bg-white rounded-xl p-3.5 border border-slate-200/80" dir="ltr">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                        English SMS / WhatsApp
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">{activeSim.advisories.en}</p>
                    </div>

                    <div className="bg-[#d9fdd3] rounded-xl p-3.5 border border-emerald-200 text-right" dir="rtl">
                      <p className="text-[11px] font-bold text-emerald-900 mb-1">
                        {lang === 'ur' ? 'اردو رهنمائی' : 'سنڌي / اردو رهنمائي'}
                      </p>
                      <p className="text-sm text-slate-900 leading-relaxed font-medium">
                        {lang === 'ur' ? activeSim.advisories.ur : activeSim.advisories.sd}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('triage')}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline underline-offset-2 text-start cursor-pointer"
                  >
                    {t.navTriage} →
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        `${activeSim.advisories[lang]}\n\n(${activeSim.advisories.en})`,
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-4 h-4" />
                    {t.copyAlert}
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'triage' && (
          <LeafTriagePanel
            lang={lang}
            plotId={selectedPlotId}
            plots={overview?.plots}
            weather={overview?.weather}
            onCopyText={handleCopyText}
          />
        )}

        {activeTab === 'audit' && overview && (
          <ModelAuditPanel diagnostics={overview.diagnostics} lang={lang} />
        )}

        {activeTab === 'prdSlides' && (
          <PrdAndSlidesPanel
            lang={lang}
            diagnostics={overview?.diagnostics}
            weather={overview?.weather}
            onJumpToTab={(tab) => setActiveTab(tab)}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            <strong className="text-slate-700">AgriSense Thar</strong> · Team: Duropati Rathi(Team Leader), Devya Nand, Dr. Qurat ul ain Shaheen, Priya Nand
          </p>
          <p className="text-amber-900 font-medium">
            Whole Tharparkar (Thar + Parkar) · Open-Meteo 5-Zone Weather · Simulated IoT Soil Probe &amp; SAVI Proxy
          </p>
        </div>
      </footer>
    </div>
  );
}
