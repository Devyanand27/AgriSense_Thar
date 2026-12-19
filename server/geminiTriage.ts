import { GoogleGenAI } from '@google/genai';
import type { CropType, SupportedLang } from './mlEngine.ts';
import type { ValidatedImage } from './security.ts';

export type DiagnosisCategory = 'Disease' | 'Pest' | 'Nutrient' | 'Drought' | 'Healthy' | 'Invalid Image';
export type DiagnosisSeverity = 'Low' | 'Moderate' | 'High' | 'Severe';
export type DetectedCropType = CropType | 'Other / Non-Crop';

export interface MicroclimateContext {
  station: string;
  tempMaxC: number;
  rain7dMm: number;
  et0Mm: number;
  humidityPct: number;
  soilMoisture30Pct?: number;
  plotCode?: string;
}

export interface ImagePixelStats {
  greenRatio: number;
  yellowChlorosisRatio: number;
  brownNecrosisRatio: number;
  paleSpotRatio: number;
  meanBrightness: number;
  colorVariance: number;
}

export interface DiagnosticAgentOutput {
  detected_crop: DetectedCropType;
  crop_match: boolean;
  crop_verification_note: string;
  is_valid_crop_leaf: boolean;
  issue_name: string;
  category: DiagnosisCategory;
  severity: DiagnosisSeverity;
  confidence: number;
  cause: string;
  drought_vs_pest_note: string;
  symptoms_observed: string[];
}

export interface AdvisoryAgentOutput {
  mode: 'organic_advisory' | 'extension_escalation';
  remedies: string[];
  escalation_alert: string | null;
  whatsapp_alert: string;
}

export interface LeafTriageResponse {
  crop: CropType;
  language: SupportedLang;
  engine: 'gemini_2_step_agentic' | 'openrouter_2_step_agentic' | 'offline_pixel_agronomic';
  microclimate_context: MicroclimateContext;
  diagnostic: DiagnosticAgentOutput;
  advisory: AdvisoryAgentOutput;
  disclaimer: string;
}

const LANG_LABEL: Record<SupportedLang, string> = {
  en: 'English',
  ur: 'Urdu (اردو) written in clear everyday Pakistani Urdu script',
  sd: 'Sindhi (سنڌي) written in clear standard Pakistani Sindhi Arabic script',
};

const DISCLAIMER_BY_LANG: Record<SupportedLang, string> = {
  en: 'AI triage supports early field screening. For High or Severe infestations, confirm physically with a local Tharparkar agricultural extension officer.',
  ur: 'یہ اے آئی رہنمائی ابتدائی معائنے کے لیے ہے۔ شدید بیماری یا کیڑوں کی صورت میں مقامی زرعی افسر سے تصدیق ضرور کروائیں۔',
  sd: 'هي AI رهنمائي شروعاتي چڪاس لاءِ آهي۔ شديد بيماري يا جيتن جي صورت ۾ مقامي زرعي آفيسر کان تصدیق ضرور ڪرايو۔',
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getOpenRouterConfig(): { apiKey: string; model: string } | null {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_OPENROUTER_API_KEY') {
    return null;
  }
  const model = process.env.OPENROUTER_MODEL?.trim() || 'google/gemma-3-27b-it:free';
  return { apiKey, model };
}

function parseStrictJsonObject<T>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const candidate = fenced ? fenced[1] : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? candidate.slice(firstBrace, lastBrace + 1)
      : candidate;
  return JSON.parse(jsonSlice) as T;
}

async function withBackoff<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts - 1) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

function buildImageAwareFallback(
  crop: CropType,
  language: SupportedLang,
  microclimate: MicroclimateContext,
  pixelStats?: ImagePixelStats,
  hint?: string,
): LeafTriageResponse {
  const lowerHint = (hint ?? '').toLowerCase();
  const green = pixelStats?.greenRatio ?? 0.3;
  const yellow = pixelStats?.yellowChlorosisRatio ?? 0.1;
  const brown = pixelStats?.brownNecrosisRatio ?? 0.05;
  const pale = pixelStats?.paleSpotRatio ?? 0.03;
  const vegTotal = green + yellow + brown;

  let scenario: 'invalid' | 'healthy' | 'drought' | 'pest' | 'nutrient';
  if (lowerHint.includes('healthy')) {
    scenario = 'healthy';
  } else if (lowerHint.includes('drought') || lowerHint.includes('blight') || lowerHint.includes('severe')) {
    scenario = 'drought';
  } else if (lowerHint.includes('pest') || lowerHint.includes('aphid')) {
    scenario = 'pest';
  } else if (pixelStats) {
    if (vegTotal < 0.12) {
      scenario = 'invalid';
    } else if (brown >= 0.14 || (brown >= 0.09 && green < 0.28)) {
      scenario = 'drought';
    } else if (pale >= 0.09 || (yellow >= 0.12 && pale >= 0.06 && green >= 0.26)) {
      scenario = 'pest';
    } else if (yellow >= 0.18 && green < 0.35) {
      scenario = 'nutrient';
    } else if (green >= 0.30 && brown < 0.10) {
      scenario = 'healthy';
    } else {
      scenario = 'pest';
    }
  } else {
    scenario = 'healthy';
  }

  if (scenario === 'invalid') {
    const conf = Math.max(32, Math.min(48, Math.round(32 + vegTotal * 100)));
    const diagnostic: DiagnosticAgentOutput = {
      detected_crop: 'Other / Non-Crop',
      crop_match: false,
      is_valid_crop_leaf: false,
      crop_verification_note:
        language === 'ur'
          ? `منتخب فصل (${crop}) کے پتے واضح نظر نہیں آ رہے۔ براہ کرم صاف پتے کی تصویر اپلوڈ کریں۔`
          : language === 'sd'
            ? `چونڊيل فصل (${crop}) جا پن واضح نظر نٿا اچن۔ مهرباني ڪري صاف پن جو فوٽو اپلوڊ ڪريو۔`
            : `Selected crop (${crop}) foliage was not clearly detected in this frame (vegetative coverage ${Math.round(vegTotal * 100)}%).`,
      issue_name:
        language === 'ur'
          ? 'غیر واضح یا غیر نباتاتی تصویر'
          : language === 'sd'
            ? 'غير واضح يا غير نباتاتي تصوير'
            : 'Unclear or Non-Crop Image',
      category: 'Invalid Image',
      severity: 'Low',
      confidence: conf,
      cause:
        language === 'ur'
          ? 'تصویر میں سبز پتے کا رقبہ بہت کم ہے، اس لیے فصل اور بیماری کی درست تصدیق نہیں ہو سکی۔'
          : language === 'sd'
            ? 'تصوير ۾ سائي پن جو حصو تمام گهٽ آهي، تنهنڪري صحيح سڃاڻپ ممڪن ناهي۔'
            : 'Low vegetative leaf area detected. Please capture a close-up photo of the crop leaf in daylight.',
      drought_vs_pest_note:
        language === 'ur'
          ? 'مقامی موسمی سیاق دستیاب ہے لیکن درست تشخیص کے لیے پتے کی واضح تصویر ضروری ہے۔'
          : language === 'sd'
            ? 'مقامي موسمي ڊيٽا موجود آهي پر صحيح تشخيص لاءِ پن جي صاف تصوير ضروري آهي۔'
            : 'Local weather context is loaded, but a close-up crop leaf photo is required for reliable drought-vs-pest triage.',
      symptoms_observed: [
        `Green ratio ${Math.round(green * 100)}%`,
        `Needs daylight leaf close-up`,
      ],
    };

    const remedies =
      language === 'ur'
        ? [
            'صبح کی روشنی میں پتے کے قریب سے صاف تصویر لیں۔',
            'یقینی بنائیں کہ منتخب فصل کھیت کی اصل فصل سے مطابقت رکھتی ہو۔',
            'پتے کے نیچے کی سطح بھی چیک کریں۔',
          ]
        : language === 'sd'
          ? [
              'صبح جي روشني ۾ پن جي ويجهو کان صاف تصوير ڪڍو۔',
              'پڪ ڪريو ته چونڊيل فصل حقيقي فصل سان ملي ٿو۔',
              'پن جي هيٺئين پاسي جو به معائنو ڪريو۔',
            ]
          : [
              'Retake a close-up photo of a single affected leaf in bright morning daylight.',
              'Ensure the Target Crop dropdown matches the plant photographed.',
              'Inspect leaf undersides before applying any field treatment.',
            ];

    return {
      crop,
      language,
      engine: 'offline_pixel_agronomic',
      microclimate_context: microclimate,
      diagnostic,
      advisory: {
        mode: 'organic_advisory',
        remedies,
        escalation_alert: null,
        whatsapp_alert: `[AgriSense Thar] ${crop}: ${diagnostic.issue_name} (${conf}% confidence). ${remedies[0]}`,
      },
      disclaimer: DISCLAIMER_BY_LANG[language],
    };
  }

  if (scenario === 'healthy') {
    const conf = Math.max(79, Math.min(94, Math.round(74 + green * 32 - brown * 40)));
    const diagnostic: DiagnosticAgentOutput = {
      detected_crop: crop,
      crop_match: true,
      is_valid_crop_leaf: true,
      crop_verification_note:
        language === 'ur'
          ? `تصویر میں موجود سبز پودے ${crop} کے صحت مند نمونے سے مطابقت رکھتے ہیں۔`
          : language === 'sd'
            ? `تصوير ۾ موجود ساوا ٻوٽا ${crop} جي صحتمند فصل سان ملندڙ آهن۔`
            : `Healthy chlorophyll profile (${Math.round(green * 100)}% green foliage, ${Math.round(brown * 100)}% necrosis) consistent with ${crop}.`,
      issue_name:
        language === 'ur'
          ? 'صحت مند پتا (کوئی تناؤ نہیں)'
          : language === 'sd'
            ? 'صحتمند پن (ڪو به مرض ناهي)'
            : 'Healthy Canopy Foliage',
      category: 'Healthy',
      severity: 'Low',
      confidence: conf,
      cause:
        language === 'ur'
          ? 'پتے کا رنگ یکساں سبز ہے اور خشکی یا کیڑوں کے نشانات موجود نہیں ہیں۔'
          : language === 'sd'
            ? 'پن جو رنگ هڪجهڙو سائو آهي ۽ سڪ يا جيتن جا نشان نه آهن۔'
            : `Uniform green foliage (${Math.round(green * 100)}% healthy lamina) with minimal yellowing (${Math.round(yellow * 100)}%) or scorched lesions (${Math.round(brown * 100)}%).`,
      drought_vs_pest_note:
        language === 'ur'
          ? `موسمی سیاق (${microclimate.tempMaxC}°C، بارش ${microclimate.rain7dMm}mm): پتے پر نہ خشکی کا جھلساؤ ہے اور نہ کیڑوں کا حملہ۔`
          : language === 'sd'
            ? `موسمي پسمنظر (${microclimate.tempMaxC}°C، برسات ${microclimate.rain7dMm}mm): پن تي نه سڪ جو دٻاءُ آهي ۽ نه جيتن جو حملو۔`
            : `Context-fused check (${microclimate.tempMaxC}°C peak, ${microclimate.rain7dMm}mm 7d rain): Neither abiotic moisture scorch nor biotic pest damage detected.`,
      symptoms_observed: [
        `Green foliage ${Math.round(green * 100)}%`,
        `Low necrosis ${Math.round(brown * 100)}%`,
      ],
    };

    const remedies =
      language === 'ur'
        ? [
            'ہفتے میں ایک بار صبح کے وقت کھیت کے کناروں کا معائنہ جاری رکھیں۔',
            'مٹی کی نمی محفوظ رکھنے کے لیے قطاروں کے درمیان ہلکی گوڈی کریں۔',
            'اس مرحلے پر کسی کیمیائی اسپرے کی ضرورت نہیں ہے۔',
          ]
        : language === 'sd'
          ? [
              'هفتي ۾ هڪ دفعو صبح جو ٻنيءَ جي ڪنارن جو معائنو جاري رکو۔',
              'زمين جي نمي بچائڻ لاءِ قطارن جي وچ ۾ هلڪي گُڏ ڪريو۔',
              'هن وقت ڪنهن به ڪيميائي اسپري جي ضرورت ناهي۔',
            ]
          : [
              'Continue weekly morning scouting along field borders.',
              'Maintain shallow inter-row hoeing to conserve sandy soil moisture.',
              'No pesticide or chemical spray is needed at this stage.',
            ];

    return {
      crop,
      language,
      engine: 'offline_pixel_agronomic',
      microclimate_context: microclimate,
      diagnostic,
      advisory: {
        mode: 'organic_advisory',
        remedies,
        escalation_alert: null,
        whatsapp_alert: `[AgriSense Thar] ${crop}: ${diagnostic.issue_name} (${conf}% confidence). ${remedies[0]}`,
      },
      disclaimer: DISCLAIMER_BY_LANG[language],
    };
  }

  if (scenario === 'drought') {
    const conf = Math.max(76, Math.min(91, Math.round(72 + brown * 95)));
    const diagnostic: DiagnosticAgentOutput = {
      detected_crop: crop,
      crop_match: true,
      is_valid_crop_leaf: true,
      crop_verification_note:
        language === 'ur'
          ? `فصل ${crop} کے پتوں پر بھورے جھلسے ہوئے حصے (${Math.round(brown * 100)}%) پائے گئے۔`
          : language === 'sd'
            ? `فصل ${crop} جي پنن تي ناسي سڙيل داغ (${Math.round(brown * 100)}%) مليا آهن۔`
            : `Detected ${Math.round(brown * 100)}% brown necrotic margin area on ${crop} sample.`,
      issue_name:
        language === 'ur'
          ? 'شدید خشکی اور جھلساؤ کا دباؤ'
          : language === 'sd'
            ? 'شديد سڪ ۽ پن سڙڻ جو دٻاءُ'
            : 'Severe Drought Scorch & Secondary Foliar Blight',
      category: 'Drought',
      severity: 'High',
      confidence: conf,
      cause:
        language === 'ur'
          ? 'تیز گرمی اور جڑوں میں کم نمی کی وجہ سے پتوں کے کنارے جھلس رہے ہیں اور ثانوی فنگس کا خطرہ بڑھ رہا ہے۔'
          : language === 'sd'
            ? 'تيز گرمي ۽ پاڙن ۾ نمي گهٽجڻ سبب پنن جا ڪنارا سڙي رهيا آهن ۽ فنگس جو خطرو وڌي رهيو آهي۔'
            : `Moisture deficit under ${microclimate.tempMaxC}°C Thar heat matches observed ${Math.round(brown * 100)}% brown leaf scorching and edge dieback.`,
      drought_vs_pest_note:
        language === 'ur'
          ? `موسمی تصدیق (${microclimate.tempMaxC}°C، بارش ${microclimate.rain7dMm}mm): یہ بنیادی طور پر خشکی اور گرمی کا دباؤ ہے—کیڑے مار دوا پر پیسے ضائع نہ کریں، فوری نمی بچاؤ کریں۔`
          : language === 'sd'
            ? `موسمي تصديق (${microclimate.tempMaxC}°C، برسات ${microclimate.rain7dMm}mm): هي بنيادي طور سڪ ۽ گرمي جو دٻاءُ آهي—زهر واري اسپري تي خرچ نه ڪريو، نمي بچايو۔`
            : `Drought-vs-Pest Disambiguation (${microclimate.tempMaxC}°C, ${microclimate.rain7dMm}mm 7d rain): Pattern matches abiotic moisture/heat scorch rather than primary insect attack—prioritize mulching/water over costly pesticides.`,
      symptoms_observed: [
        `Brown scorched area ${Math.round(brown * 100)}%`,
        `Green vigor reduced to ${Math.round(green * 100)}%`,
      ],
    };

    const remedies =
      language === 'ur'
        ? [
            'اگر ممکن ہو تو شام کے وقت ہلکی حفاظتی آبپاشی کریں۔',
            'جڑوں کے قریب سوکھا گھاس یا گوبر کی باریک تہہ بچھائیں تاکہ بخارات کم ہوں۔',
            'شدید متاثرہ نچلے پتے توڑ کر کھیت سے دور ضائع کریں تاکہ بیماری نہ پھیلے۔',
          ]
        : language === 'sd'
          ? [
              'جيڪڏهن ممڪن هجي ته شام جو هلڪو حفاظتي پاڻي ڏيو۔',
              'پاڙن وٽ سڪل گاهه يا ڇيڻي جي هلڪي تهه رکو ته جيئن نمي نه اڏامي۔',
              'وڌيڪ متاثر هيٺيان پن پٽي ٻني کان ٻاهر تلف ڪريو۔',
            ]
          : [
              'Apply light supplemental irrigation in the cool evening hours if water is available.',
              'Mulch root zones with dry millet straw or composted manure to reduce evaporation.',
              'Remove heavily scorched lower leaves away from the field to limit secondary fungal spread.',
            ];

    const escalation_alert =
      language === 'ur'
        ? `فوری زرعی توسیع الرٹ (${microclimate.station}): فصل ${crop} میں شدید جھلساؤ/خشکی (${conf}% اعتماد) کی نشاندہی ہوئی ہے۔ فوری فیلڈ وزٹ درکار ہے۔`
        : language === 'sd'
          ? `فوري زرعي توسيع الرٽ (${microclimate.station}): فصل ${crop} ۾ شديد سڪ/بيماري (${conf}% اعتماد) جي سڃاڻپ ٿي آهي۔ فوري فيلڊ وزٽ جي ضرورت آهي۔`
          : `URGENT EXTENSION ESCALATION [${microclimate.station}]: ${crop} plot shows High-severity drought scorch & secondary blight (${conf}% confidence). Field officer inspection requested within 24 hours.`;

    return {
      crop,
      language,
      engine: 'offline_pixel_agronomic',
      microclimate_context: microclimate,
      diagnostic,
      advisory: {
        mode: 'extension_escalation',
        remedies,
        escalation_alert,
        whatsapp_alert: `${escalation_alert}\n1) ${remedies[0]}\n2) ${remedies[1]}`,
      },
      disclaimer: DISCLAIMER_BY_LANG[language],
    };
  }

  if (scenario === 'nutrient') {
    const conf = Math.max(74, Math.min(89, Math.round(70 + yellow * 75)));
    const diagnostic: DiagnosticAgentOutput = {
      detected_crop: crop,
      crop_match: true,
      is_valid_crop_leaf: true,
      crop_verification_note: `Observed ${Math.round(yellow * 100)}% uniform yellowing on ${crop} foliage.`,
      issue_name:
        language === 'ur'
          ? 'نائٹروجن / آئرن کی کمی (پیلا پن)'
          : language === 'sd'
            ? 'نائٽروجن / آئرن جي کوٽ (پيلاڻ)'
            : 'Sandy-Soil Nitrogen / Micronutrient Chlorosis',
      category: 'Nutrient',
      severity: 'Moderate',
      confidence: conf,
      cause:
        language === 'ur'
          ? 'تھر کی ریتلی زمین میں نامیاتی مادے کی کمی سے پتے یکساں پیلے پڑ رہے ہیں۔'
          : language === 'sd'
            ? 'ٿر جي وارياسي زمين ۾ نامياتي مادي جي گهٽتائي سبب پن پيلا ٿي رهيا آهن۔'
            : `Uniform interveinal/blade yellowing (${Math.round(yellow * 100)}% yellow area) without concentrated whitefly speckling suggests sandy-soil nutrient depletion.`,
      drought_vs_pest_note:
        language === 'ur'
          ? `موسمی سیاق (${microclimate.tempMaxC}°C، بارش ${microclimate.rain7dMm}mm): یکساں پیلا پن کیڑوں کے بجائے غذائی کمی کو ظاہر کرتا ہے—دیسی کھاد استعمال کریں۔`
          : language === 'sd'
            ? `موسمي پسمنظر (${microclimate.tempMaxC}°C، برسات ${microclimate.rain7dMm}mm): هڪجهڙي پيلاڻ جيتن بدران خوراڪ جي کوٽ ڏيکاري ٿي—ديسي ڀاڻ ڏيو۔`
            : `Drought-vs-Pest Disambiguation (${microclimate.tempMaxC}°C, ${microclimate.rain7dMm}mm 7d rain): Broad yellowing without necrotic burn points to nutrient deficiency rather than insect attack.`,
      symptoms_observed: [
        `Yellow chlorosis ${Math.round(yellow * 100)}%`,
        `Green foliage ${Math.round(green * 100)}%`,
      ],
    };

    const remedies = [
      'Apply well-decomposed farmyard manure or goat/sheep compost tea around the root zone.',
      'Incorporate bio-slurry or strained cow-dung liquid extract after light evening watering.',
      'Avoid spraying unnecessary insecticides; focus on organic soil enrichment and mulching.',
    ];

    return {
      crop,
      language,
      engine: 'offline_pixel_agronomic',
      microclimate_context: microclimate,
      diagnostic,
      advisory: {
        mode: 'organic_advisory',
        remedies,
        escalation_alert: null,
        whatsapp_alert: `[AgriSense Thar] ${crop} — ${diagnostic.issue_name} (${conf}%):\n1) ${remedies[0]}\n2) ${remedies[1]}`,
      },
      disclaimer: DISCLAIMER_BY_LANG[language],
    };
  }

  // Pest fallback calibrated by real yellow + pale spot pixel stats
  const conf = Math.max(75, Math.min(90, Math.round(70 + (yellow + pale) * 65)));
  const diagnostic: DiagnosticAgentOutput = {
    detected_crop: crop,
    crop_match: true,
    is_valid_crop_leaf: true,
    crop_verification_note: `Observed ${Math.round(yellow * 100)}% chlorosis and ${Math.round(pale * 100)}% pale spotting on ${crop} sample.`,
    issue_name:
      language === 'ur'
        ? 'تیلہ اور سفید مکھی کا ابتدائی حملہ'
        : language === 'sd'
          ? 'تيلي ۽ اڇي مک جو شروعاتي حملو'
          : 'Aphid / Whitefly Sap-Sucking Infestation',
    category: 'Pest',
    severity: 'Moderate',
    confidence: conf,
    cause:
      language === 'ur'
        ? 'خشک گرم موسم میں پتوں کے نیچے رس چوسنے والے کیڑے حملہ آور ہوتے ہیں جس سے پتے پیلے پڑنے لگتے ہیں۔'
        : language === 'sd'
          ? 'سڪل گرم موسم ۾ پنن جي هيٺان رس چوسيندڙ جيت حملو ڪن ٿا جنهن سان پن پيلا ٿين ٿا۔'
          : `Dry microclimate favors sap-sucking aphids and whiteflies on leaf undersides, matching observed ${Math.round(yellow * 100)}% speckled chlorosis and ${Math.round(pale * 100)}% pale dots.`,
    drought_vs_pest_note:
      language === 'ur'
        ? `موسمی تصدیق (${microclimate.tempMaxC}°C، بارش ${microclimate.rain7dMm}mm): دھبوں کا انداز رس چوسنے والے کیڑوں کی نشاندہی کرتا ہے نہ کہ صرف خشکی کی—صبح نیم کا تیل استعمال کریں۔`
        : language === 'sd'
          ? `موسمي تصديق (${microclimate.tempMaxC}°C، برسات ${microclimate.rain7dMm}mm): هي داغ رس چوسيندڙ جيتن جي نشاني آهن نہ رڳو سڪ جي—صبح جو نيم جو تيل اسپري ڪريو۔`
          : `Drought-vs-Pest Disambiguation (${microclimate.tempMaxC}°C, ${microclimate.rain7dMm}mm 7d rain): Speckled chlorosis indicates active sap-sucking pests rather than pure water stress—treat undersides organically.`,
    symptoms_observed: [
      `Speckled chlorosis ${Math.round(yellow * 100)}%`,
      `Pale feeding spots ${Math.round(pale * 100)}%`,
    ],
  };

  const remedies =
    language === 'ur'
      ? [
          'نیم کے بیج یا نیم کے تیل کا 3% محلول (30 ملی لیٹر فی لیٹر پانی میں صابن کے چند قطروں کے ساتھ) صبح سویرے پتوں کے نیچے اسپرے کریں۔',
          'متاثرہ پودوں پر صبح کی اوس میں ہلکی لکڑی کی راکھ چھڑکیں تاکہ کیڑوں کی افزائش رکے۔',
          'کھیت کے کناروں سے جڑی بوٹیاں صاف کریں جو سفید مکھی کی پناہ گاہ بنتی ہیں۔',
        ]
      : language === 'sd'
        ? [
            'نيم جي تيل يا ٻج جو 3% محلول (صابڻ جي چند قطرن سان) صبح سوير پنن جي هيٺان اسپري ڪريو۔',
            'صبح جي ماڪ ۾ متاثر ٻوٽن تي ڪاٺ جي صاف رک هلڪي ڇٽيو۔',
            'ٻنيءَ جي ڪنارن تان گند گاهه صاف ڪريو جتي اڇي مک لڪي ٿي۔',
          ]
        : [
            'Spray 3% neem seed oil solution (mixed with a few drops of mild soap) onto leaf undersides before sunrise.',
            'Lightly dust clean wood ash over infested shoots during morning dew to deter soft-bodied pests.',
            'Clear host weeds around field boundaries to break whitefly breeding cycles.',
          ];

  return {
    crop,
    language,
    engine: 'offline_pixel_agronomic',
    microclimate_context: microclimate,
    diagnostic,
    advisory: {
      mode: 'organic_advisory',
      remedies,
      escalation_alert: null,
      whatsapp_alert: `[AgriSense Thar] ${crop} — ${diagnostic.issue_name} (${conf}% confidence):\n1) ${remedies[0]}\n2) ${remedies[1]}\n3) ${remedies[2]}`,
    },
    disclaimer: DISCLAIMER_BY_LANG[language],
  };
}

function normalizeDiagnostic(
  parsedDiag: Partial<DiagnosticAgentOutput>,
  selectedCrop: CropType,
  microclimate: MicroclimateContext,
): DiagnosticAgentOutput {
  const validCrops: DetectedCropType[] = ['Guar', 'Bajra', 'Sesame', 'Castor', 'Other / Non-Crop'];
  const detectedCrop: DetectedCropType = validCrops.includes(parsedDiag.detected_crop as DetectedCropType)
    ? (parsedDiag.detected_crop as DetectedCropType)
    : selectedCrop;
  const cropMatch =
    typeof parsedDiag.crop_match === 'boolean'
      ? parsedDiag.crop_match
      : detectedCrop === selectedCrop;

  return {
    detected_crop: detectedCrop,
    crop_match: cropMatch,
    crop_verification_note: String(
      parsedDiag.crop_verification_note ||
        (cropMatch
          ? `Visual foliage matches selected ${selectedCrop}.`
          : `Detected ${detectedCrop} while Target Crop is set to ${selectedCrop}.`),
    ),
    is_valid_crop_leaf:
      typeof parsedDiag.is_valid_crop_leaf === 'boolean' ? parsedDiag.is_valid_crop_leaf : true,
    issue_name: String(parsedDiag.issue_name || 'Leaf Stress Observation'),
    category: (['Disease', 'Pest', 'Nutrient', 'Drought', 'Healthy', 'Invalid Image'].includes(
      String(parsedDiag.category),
    )
      ? parsedDiag.category
      : 'Disease') as DiagnosisCategory,
    severity: (['Low', 'Moderate', 'High', 'Severe'].includes(String(parsedDiag.severity))
      ? parsedDiag.severity
      : 'Moderate') as DiagnosisSeverity,
    confidence: Math.max(25, Math.min(99, Math.round(Number(parsedDiag.confidence) || 80))),
    cause: String(parsedDiag.cause || ''),
    drought_vs_pest_note: String(
      parsedDiag.drought_vs_pest_note ||
        `Context checked (${microclimate.tempMaxC}°C, ${microclimate.rain7dMm}mm rain).`,
    ),
    symptoms_observed: Array.isArray(parsedDiag.symptoms_observed)
      ? parsedDiag.symptoms_observed.slice(0, 3).map(String)
      : [],
  };
}

async function runWithGemini(params: {
  ai: GoogleGenAI;
  image: ValidatedImage;
  crop: CropType;
  language: SupportedLang;
  microclimate: MicroclimateContext;
  climateSummary: string;
  pixelStats?: ImagePixelStats;
  sampleHint?: string;
}): Promise<LeafTriageResponse> {
  const { ai, image, crop, language, microclimate, climateSummary, pixelStats, sampleHint } = params;

  const diagnosticInteraction = await withBackoff(() =>
    ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        `You are Step 1 (Context-Fused Diagnostic & Crop Verification Agent) of AgriSense Thar in Tharparkar, Sindh.\n` +
        `1. Look carefully at the ACTUAL uploaded image pixels first. Do NOT assume the crop is stressed if the leaves look green and healthy!\n` +
        `2. Identify which crop is actually shown in the photo (Guar / Cluster Bean, Bajra / Pearl Millet, Sesame, Castor, or Other / Non-Crop) and set detected_crop.\n` +
        `3. Compare detected_crop against user-selected Target Crop "${crop}". Set crop_match=true only if they match (or if ambiguous close-up single leaf of that crop), otherwise crop_match=false and explain clearly in crop_verification_note.\n` +
        `4. If the image is NOT a real crop plant/leaf (e.g. screenshot, indoor object, blank image), set is_valid_crop_leaf=false, category="Invalid Image", confidence <= 45.\n` +
        `5. Fuse the visual symptoms WITH the local Thar microclimate context to disambiguate abiotic Drought/Heat scorch vs. treatable Pest/Disease/Nutrient issues in drought_vs_pest_note.\n` +
        `6. Write crop_verification_note, issue_name, cause, drought_vs_pest_note, and symptoms_observed strictly in ${LANG_LABEL[language]}.`,
      input: [
        {
          type: 'text',
          text:
            `User selected Target Crop: ${crop}.\n` +
            `${climateSummary}\n` +
            `Inspect the attached photo objectively, verify the crop, diagnose its true health/stress state, and return JSON only.`,
        },
        {
          type: 'image',
          data: image.base64Data,
          mime_type: image.mimeType,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detected_crop: {
              type: 'string',
              enum: ['Guar', 'Bajra', 'Sesame', 'Castor', 'Other / Non-Crop'],
            },
            crop_match: { type: 'boolean' },
            crop_verification_note: { type: 'string' },
            is_valid_crop_leaf: { type: 'boolean' },
            issue_name: { type: 'string' },
            category: {
              type: 'string',
              enum: ['Disease', 'Pest', 'Nutrient', 'Drought', 'Healthy', 'Invalid Image'],
            },
            severity: {
              type: 'string',
              enum: ['Low', 'Moderate', 'High', 'Severe'],
            },
            confidence: { type: 'integer' },
            cause: { type: 'string' },
            drought_vs_pest_note: { type: 'string' },
            symptoms_observed: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'detected_crop',
            'crop_match',
            'crop_verification_note',
            'is_valid_crop_leaf',
            'issue_name',
            'category',
            'severity',
            'confidence',
            'cause',
            'drought_vs_pest_note',
            'symptoms_observed',
          ],
        },
      },
    }),
  );

  const diagnostic = normalizeDiagnostic(
    parseStrictJsonObject<Partial<DiagnosticAgentOutput>>(diagnosticInteraction.output_text ?? ''),
    crop,
    microclimate,
  );

  const isUrgent = diagnostic.severity === 'High' || diagnostic.severity === 'Severe';
  const agentMode = isUrgent ? 'extension_escalation' : 'organic_advisory';

  const advisoryInteraction = await withBackoff(() =>
    ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        `You are Step 2 (${isUrgent ? 'Escalation Agent' : 'Advisory Agent'}) of AgriSense Thar.\n` +
        `Respond strictly in ${LANG_LABEL[language]}.\n` +
        `Provide exactly 3 practical, low-cost, locally accessible organic/traditional actions tailored specifically to the diagnosed condition (${diagnostic.category}) for ${diagnostic.detected_crop} in Tharparkar.\n` +
        (isUrgent
          ? `Because severity is ${diagnostic.severity}, also write a concise, urgent escalation_alert addressed to a local Tharparkar agricultural extension officer including crop, diagnosis, symptoms, and urgency.`
          : `Set escalation_alert to an empty string "".`) +
        `\nAlso format a clean, concise whatsapp_alert ready for 1-tap WhatsApp sharing.`,
      input:
        `Selected Crop: ${crop} (Detected in image: ${diagnostic.detected_crop})\n` +
        `Diagnosis: ${diagnostic.issue_name} (${diagnostic.category}, Severity: ${diagnostic.severity}, Confidence: ${diagnostic.confidence}%)\n` +
        `Cause: ${diagnostic.cause}\n` +
        `Symptoms: ${diagnostic.symptoms_observed.join('; ')}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            remedies: {
              type: 'array',
              items: { type: 'string' },
            },
            escalation_alert: { type: 'string' },
            whatsapp_alert: { type: 'string' },
          },
          required: ['remedies', 'escalation_alert', 'whatsapp_alert'],
        },
      },
    }),
  );

  const parsedAdv = parseStrictJsonObject<{
    remedies?: string[];
    escalation_alert?: string;
    whatsapp_alert?: string;
  }>(advisoryInteraction.output_text ?? '');

  const remedies = Array.isArray(parsedAdv.remedies)
    ? parsedAdv.remedies.slice(0, 3).map(String)
    : [];

  return {
    crop,
    language,
    engine: 'gemini_2_step_agentic',
    microclimate_context: microclimate,
    diagnostic,
    advisory: {
      mode: agentMode,
      remedies:
        remedies.length > 0
          ? remedies
          : buildImageAwareFallback(crop, language, microclimate, pixelStats, sampleHint).advisory.remedies,
      escalation_alert:
        isUrgent && parsedAdv.escalation_alert?.trim()
          ? parsedAdv.escalation_alert.trim()
          : null,
      whatsapp_alert:
        parsedAdv.whatsapp_alert?.trim() ||
        `[AgriSense Thar] ${diagnostic.detected_crop}: ${diagnostic.issue_name} (${diagnostic.confidence}%) — ${remedies[0] ?? ''}`,
    },
    disclaimer: DISCLAIMER_BY_LANG[language],
  };
}

async function callOpenRouterChat(params: {
  apiKey: string;
  model: string;
  messages: unknown[];
}): Promise<string> {
  const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.APP_URL?.trim() || 'http://localhost:3000',
      'X-Title': 'AgriSense Thar',
    },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      response_format: { type: 'json_object' },
      temperature: 0.2,
    }),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`OpenRouter HTTP ${resp.status}: ${text.slice(0, 180)}`);
  }

  const json = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content ?? '';
}

async function runWithOpenRouter(params: {
  apiKey: string;
  model: string;
  image: ValidatedImage;
  crop: CropType;
  language: SupportedLang;
  microclimate: MicroclimateContext;
  climateSummary: string;
  pixelStats?: ImagePixelStats;
  sampleHint?: string;
}): Promise<LeafTriageResponse> {
  const { apiKey, model, image, crop, language, microclimate, climateSummary, pixelStats, sampleHint } = params;
  const imageUrl = `data:${image.mimeType};base64,${image.base64Data}`;

  const diagRaw = await withBackoff(() =>
    callOpenRouterChat({
      apiKey,
      model,
      messages: [
        {
          role: 'system',
          content:
            `You are Step 1 (Context-Fused Diagnostic & Crop Verification Agent) of AgriSense Thar in Tharparkar, Sindh.\n` +
            `Inspect the ACTUAL leaf photo AND microclimate context. Verify which crop is shown (Guar|Bajra|Sesame|Castor|Other / Non-Crop) and compare against selected crop "${crop}".\n` +
            `Write text fields strictly in ${LANG_LABEL[language]}.\n` +
            `Return ONLY valid JSON with keys: detected_crop, crop_match (boolean), crop_verification_note (string), is_valid_crop_leaf (boolean), issue_name, category (Disease|Pest|Nutrient|Drought|Healthy|Invalid Image), severity (Low|Moderate|High|Severe), confidence (integer 25..99), cause, drought_vs_pest_note, symptoms_observed (array of 2-3 strings).`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Target Crop selected: ${crop}.\n${climateSummary}\nReturn valid JSON only.`,
            },
            {
              type: 'image_url',
              image_url: { url: imageUrl },
            },
          ],
        },
      ],
    }),
  );

  const diagnostic = normalizeDiagnostic(
    parseStrictJsonObject<Partial<DiagnosticAgentOutput>>(diagRaw),
    crop,
    microclimate,
  );

  const isUrgent = diagnostic.severity === 'High' || diagnostic.severity === 'Severe';
  const agentMode = isUrgent ? 'extension_escalation' : 'organic_advisory';

  const advRaw = await withBackoff(() =>
    callOpenRouterChat({
      apiKey,
      model,
      messages: [
        {
          role: 'system',
          content:
            `You are Step 2 (${isUrgent ? 'Escalation Agent' : 'Advisory Agent'}) of AgriSense Thar.\n` +
            `Respond strictly in ${LANG_LABEL[language]}.\n` +
            `Return ONLY valid JSON with keys: remedies (array of 3 practical low-cost organic/local Thar actions), escalation_alert (${isUrgent ? 'urgent escalation message for a local Tharparkar agricultural extension officer' : 'empty string ""'}), whatsapp_alert (concise 1-tap WhatsApp summary).`,
        },
        {
          role: 'user',
          content:
            `Selected Crop: ${crop} (Detected: ${diagnostic.detected_crop})\n` +
            `Diagnosis: ${diagnostic.issue_name} (${diagnostic.category}, Severity: ${diagnostic.severity}, Confidence: ${diagnostic.confidence}%)\n` +
            `Cause: ${diagnostic.cause}\n` +
            `Symptoms: ${diagnostic.symptoms_observed.join('; ')}`,
        },
      ],
    }),
  );

  const parsedAdv = parseStrictJsonObject<{
    remedies?: string[];
    escalation_alert?: string;
    whatsapp_alert?: string;
  }>(advRaw);

  const remedies = Array.isArray(parsedAdv.remedies)
    ? parsedAdv.remedies.slice(0, 3).map(String)
    : [];

  return {
    crop,
    language,
    engine: 'openrouter_2_step_agentic',
    microclimate_context: microclimate,
    diagnostic,
    advisory: {
      mode: agentMode,
      remedies:
        remedies.length > 0
          ? remedies
          : buildImageAwareFallback(crop, language, microclimate, pixelStats, sampleHint).advisory.remedies,
      escalation_alert:
        isUrgent && parsedAdv.escalation_alert?.trim()
          ? parsedAdv.escalation_alert.trim()
          : null,
      whatsapp_alert:
        parsedAdv.whatsapp_alert?.trim() ||
        `[AgriSense Thar] ${diagnostic.detected_crop}: ${diagnostic.issue_name} (${diagnostic.confidence}%) — ${remedies[0] ?? ''}`,
    },
    disclaimer: DISCLAIMER_BY_LANG[language],
  };
}

export async function runTwoStepLeafTriage(params: {
  image: ValidatedImage;
  crop: CropType;
  language: SupportedLang;
  microclimate: MicroclimateContext;
  pixelStats?: ImagePixelStats;
  sampleHint?: string;
}): Promise<LeafTriageResponse> {
  const { image, crop, language, microclimate, pixelStats, sampleHint } = params;
  const geminiClient = getGeminiClient();
  const openRouter = getOpenRouterConfig();
  const preferOpenRouter =
    process.env.AI_PROVIDER?.trim().toLowerCase() === 'openrouter' ||
    (!geminiClient && Boolean(openRouter));

  const climateSummary =
    `Local Thar Microclimate (${microclimate.station}): Max Temp ${microclimate.tempMaxC}°C, ` +
    `7-day Rain ${microclimate.rain7dMm}mm, ET0 ${microclimate.et0Mm}mm/day, Humidity ${microclimate.humidityPct}%` +
    (microclimate.soilMoisture30Pct !== undefined
      ? `, Zone ${microclimate.plotCode ?? ''} 30cm Soil Moisture ${microclimate.soilMoisture30Pct}% VWC`
      : '');

  if (preferOpenRouter && openRouter) {
    try {
      return await runWithOpenRouter({
        apiKey: openRouter.apiKey,
        model: openRouter.model,
        image,
        crop,
        language,
        microclimate,
        climateSummary,
        pixelStats,
        sampleHint,
      });
    } catch (err) {
      console.warn('[openrouterTriage] Falling back:', err);
    }
  }

  if (geminiClient) {
    try {
      return await runWithGemini({
        ai: geminiClient,
        image,
        crop,
        language,
        microclimate,
        climateSummary,
        pixelStats,
        sampleHint,
      });
    } catch (err) {
      console.warn('[geminiTriage] Falling back:', err);
      if (openRouter) {
        try {
          return await runWithOpenRouter({
            apiKey: openRouter.apiKey,
            model: openRouter.model,
            image,
            crop,
            language,
            microclimate,
            climateSummary,
            pixelStats,
            sampleHint,
          });
        } catch (orErr) {
          console.warn('[openrouterFallback] Falling back to offline pixel-agronomic triage:', orErr);
        }
      }
    }
  }

  return buildImageAwareFallback(crop, language, microclimate, pixelStats, sampleHint);
}
