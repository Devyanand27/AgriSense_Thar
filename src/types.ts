export type CropType = 'Guar' | 'Bajra' | 'Sesame' | 'Castor';
export type DetectedCropType = CropType | 'Other / Non-Crop';
export type StressClass =
  | 'Healthy'
  | 'Mild Drought Risk'
  | 'Severe Drought Stress'
  | 'Suspected Pest Anomaly';
export type SupportedLang = 'en' | 'ur' | 'sd';

export interface DailySeriesPoint {
  label: string;
  date: string;
  savi: number;
  ndvi: number;
  soilMoisture30: number;
  soilMoisture15: number;
  tempMax: number;
  rainfall: number;
  vpd: number;
}

export interface SimulationResult {
  stressClass: StressClass;
  probabilities: Record<StressClass, number>;
  predictedYieldKgHa: number;
  yieldIntervalLow: number;
  yieldIntervalHigh: number;
  regionalAvgYieldKgHa: number;
  estimatedSavi: number;
  estimatedNdvi: number;
  vpdKpa: number;
  confidencePct: number;
  topDrivers: Array<{
    feature: string;
    impact: string;
    direction: 'negative' | 'positive';
  }>;
  advisories: Record<SupportedLang, string>;
}

export interface TharPlotSummary {
  id: string;
  code: string;
  village: string;
  taluka: string;
  crop: CropType;
  coords: string;
  lat: number;
  lon: number;
  areaAcres: number;
  soilTexture: 'Sandy' | 'Sandy Loam' | 'Loamy Sand';
  daysAfterSowing: number;
  rainfall14d: number;
  soilMoisture30: number;
  soilMoisture15: number;
  tempMax: number;
  savi: number;
  ndvi: number;
  ndviDelta7d: number;
  vpd: number;
  satMissing: boolean;
  soilMissing: boolean;
  history: DailySeriesPoint[];
  simulation: SimulationResult;
}

export interface SubRegionWeather {
  name: string;
  areaLabel: string;
  lat: number;
  lon: number;
  recent7dRainMm: number;
  recentMaxTempC: number;
  recentHumidityPct: number;
  recentEt0Mm: number;
}

export interface WeatherSnapshot {
  source: 'open_meteo_live' | 'nasa_power_fallback' | 'thar_offline_cache';
  station: string;
  regionName: string;
  lat: number;
  lon: number;
  recent7dRainMm: number;
  recentMaxTempC: number;
  recentAvgMaxTempC: number;
  recentMinRain7dMm: number;
  recentMaxRain7dMm: number;
  recentHumidityPct: number;
  recentEt0Mm: number;
  subRegions: SubRegionWeather[];
  fetchedAt: string;
}

export interface SplitMetrics {
  splitName: string;
  samples: number;
  macroF1: number;
  accuracy: number;
  mapePct: number;
  rmseKgHa: number;
  r2: number;
  conformalCoverage80: number;
}

export interface AblationResult {
  modality: string;
  macroF1: number;
  mapePct: number;
}

export interface ModelDiagnostics {
  architecture: string;
  regularization: string;
  datasetSummary: {
    totalObservations: number;
    uniquePlots: number;
    seasons: string;
    crops: CropType[];
    classCounts: Record<StressClass, number>;
    cloudGapRatePct: number;
    sensorDropoutRatePct: number;
  };
  splits: SplitMetrics[];
  ablation: AblationResult[];
  confusionMatrix: {
    labels: StressClass[];
    matrix: number[][];
  };
  fitCheck: {
    trainValF1Gap: number;
    trainTestF1Gap: number;
    trainValMapeGap: number;
    overfitStatus: 'Passed (Low Variance)' | 'Warning';
    underfitStatus: 'Passed (High Skill)' | 'Warning';
    summary: string;
  };
  honestDisclosure: string;
}

export interface OverviewPayload {
  weather: WeatherSnapshot;
  plots: TharPlotSummary[];
  diagnostics: ModelDiagnostics;
}

export interface ImagePixelStats {
  greenRatio: number;
  yellowChlorosisRatio: number;
  brownNecrosisRatio: number;
  paleSpotRatio: number;
  meanBrightness: number;
  colorVariance: number;
}

export interface LeafTriageResponse {
  crop: CropType;
  language: SupportedLang;
  engine: 'gemini_2_step_agentic' | 'openrouter_2_step_agentic' | 'offline_pixel_agronomic';
  microclimate_context: {
    station: string;
    tempMaxC: number;
    rain7dMm: number;
    et0Mm: number;
    humidityPct: number;
    soilMoisture30Pct?: number;
    plotCode?: string;
  };
  diagnostic: {
    detected_crop: DetectedCropType;
    crop_match: boolean;
    crop_verification_note: string;
    is_valid_crop_leaf: boolean;
    issue_name: string;
    category: 'Disease' | 'Pest' | 'Nutrient' | 'Drought' | 'Healthy' | 'Invalid Image';
    severity: 'Low' | 'Moderate' | 'High' | 'Severe';
    confidence: number;
    cause: string;
    drought_vs_pest_note: string;
    symptoms_observed: string[];
  };
  advisory: {
    mode: 'organic_advisory' | 'extension_escalation';
    remedies: string[];
    escalation_alert: string | null;
    whatsapp_alert: string;
  };
  disclaimer: string;
}
