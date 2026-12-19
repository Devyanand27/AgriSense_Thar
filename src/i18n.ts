import type { CropType, StressClass, SupportedLang } from './types';

export interface TranslationBundle {
  appName: string;
  appSubtitle: string;
  navTelemetry: string;
  navTriage: string;
  navAudit: string;
  navPrdSlides: string;
  plotSelectorLabel: string;
  weatherLabel: string;
  kpiStressTitle: string;
  kpiYieldTitle: string;
  kpiYieldInterval: string;
  kpiMoistureTitle: string;
  kpiSaviTitle: string;
  kpiSaviSub: string;
  mapTitle: string;
  mapSubtitle: string;
  mapSector: string;
  chartTitle: string;
  chartSubtitle: string;
  chartEarlyLead: string;
  simTitle: string;
  simSubtitle: string;
  simReset: string;
  simRainfall: string;
  simMoisture: string;
  simTemp: string;
  simCloudMask: string;
  simSensorDropout: string;
  simConfidence: string;
  driversTitle: string;
  advisoryTitle: string;
  advisorySubtitle: string;
  copyAlert: string;
  copiedToast: string;
  triageTitle: string;
  triageSubtitle: string;
  triageCropLabel: string;
  triageUploadTitle: string;
  triageUploadHint: string;
  triageSamplesTitle: string;
  triageAnalyzeBtn: string;
  triageAnalyzing: string;
  triageStep1: string;
  triageStep2: string;
  triageMicroclimateLabel: string;
  triageDisambiguationTitle: string;
  triageRemedies: string;
  triageEscalation: string;
  triageCopyWhatsapp: string;
  auditTitle: string;
  auditSubtitle: string;
  teamTitle: string;
  teamSubtitle: string;
  teamLeaderRole: string;
  teamMemberRole: string;
  crops: Record<CropType, string>;
  stress: Record<StressClass, string>;
}

export const TRANSLATIONS: Record<SupportedLang, TranslationBundle> = {
  en: {
    appName: 'AgriSense Thar',
    appSubtitle: 'Multimodal Crop Stress, Yield Forecast & AI Leaf Triage · Whole Tharparkar (Thar + Parkar), Sindh',
    navTelemetry: 'Field Telemetry',
    navTriage: 'AI Leaf Triage',
    navAudit: 'Model & Team',
    navPrdSlides: 'PRD & Pitch Slides',
    plotSelectorLabel: 'Select Thar / Parkar Zone',
    weatherLabel: 'Tharparkar Regional Weather',
    kpiStressTitle: 'Stress Risk Level',
    kpiYieldTitle: 'Forecasted Yield (80% PI)',
    kpiYieldInterval: '80% Conformal Interval',
    kpiMoistureTitle: 'Soil Moisture (30cm)',
    kpiSaviTitle: 'Satellite SAVI (L=0.5)',
    kpiSaviSub: 'Arid sandy-soil vegetation index',
    mapTitle: 'Tharparkar (Thar + Parkar) Parcel Grid',
    mapSubtitle: 'Click any equivalent taluka zone to inspect telemetry & stress drivers',
    mapSector: 'Whole Tharparkar · 10 Equivalent Zones',
    chartTitle: '14-Day Multimodal Fusion Trend',
    chartSubtitle: 'Sub-surface soil moisture drops days before canopy SAVI/NDVI visibly dips',
    chartEarlyLead: 'Early-Warning Lead Time: 6–10 days',
    simTitle: 'What-If Scenario & Resilience Simulator',
    simSubtitle: 'Adjust weather, moisture, or sensor-dropout flags for live ML inference.',
    simReset: 'Reset to Plot Baseline',
    simRainfall: '14-Day Cumulative Rainfall',
    simMoisture: '30cm Soil Moisture (Simulated IoT)',
    simTemp: 'Max Daily Temperature',
    simCloudMask: 'Simulate Monsoon Cloud Cover (Satellite Missing)',
    simSensorDropout: 'Simulate IoT Soil Probe Dropout',
    simConfidence: 'Multimodal Model Confidence',
    driversTitle: 'Explainable Stress Drivers',
    advisoryTitle: 'Actionable Farmer Advisory',
    advisorySubtitle: 'Low-bandwidth SMS / WhatsApp alert ready for field dispatch',
    copyAlert: 'Copy WhatsApp Alert',
    copiedToast: 'Advisory copied to clipboard!',
    triageTitle: 'Gemini 2-Step Agentic Crop Leaf Triage',
    triageSubtitle: 'Upload a crop leaf photo or test a built-in Thar sample leaf for 60-second diagnosis & localized remedies.',
    triageCropLabel: 'Target Crop',
    triageUploadTitle: 'Upload Leaf Photo (JPG / PNG, max 10 MB)',
    triageUploadHint: 'Tap to choose from gallery/camera or drag and drop a leaf photo',
    triageSamplesTitle: 'Instant Demo Sample Leaves',
    triageAnalyzeBtn: 'Run 2-Step AI Triage',
    triageAnalyzing: 'Running Diagnostic & Advisory Agents...',
    triageStep1: 'Step 1 · Diagnostic Agent (Vision + Microclimate)',
    triageStep2: 'Step 2 · Advisory / Escalation Agent',
    triageMicroclimateLabel: 'Fused Thar Microclimate Context',
    triageDisambiguationTitle: 'Drought vs. Pest Disambiguation (PoC Value-Add)',
    triageRemedies: '3 Low-Cost Organic / Local Remedies',
    triageEscalation: 'Urgent Extension-Worker Escalation Alert',
    triageCopyWhatsapp: 'Copy WhatsApp Alert',
    auditTitle: 'Anti-Overfitting & Disjoint Validation Audit',
    auditSubtitle: 'Plot-disjoint & season-disjoint verification across 2018–2025 Thar Kharif seasons',
    teamTitle: 'Project Team — AgriSense Thar',
    teamSubtitle: 'Built for smallholder resilience across Tharparkar & arid Sindh',
    teamLeaderRole: 'Team Leader',
    teamMemberRole: 'Team Member',
    crops: {
      Guar: 'Guar (Cluster Bean)',
      Bajra: 'Bajra (Pearl Millet)',
      Sesame: 'Sesame (Til)',
      Castor: 'Castor (Arandi)',
    },
    stress: {
      Healthy: 'Healthy',
      'Mild Drought Risk': 'Mild Drought Risk',
      'Severe Drought Stress': 'Severe Drought Stress',
      'Suspected Pest Anomaly': 'Suspected Pest Anomaly',
    },
  },
  ur: {
    appName: 'ایگری سینس تھر',
    appSubtitle: 'فصل کے دباؤ، پیداوار کی پیشگوئی اور اے آئی پتوں کی تشخیص · مکمل تھرپارکر (تھر + پارکر)، سندھ',
    navTelemetry: 'فیلڈ ٹیلی میٹری',
    navTriage: 'اے آئی پتوں کا معائنہ',
    navAudit: 'ماڈل اور ٹیم',
    navPrdSlides: 'PRD اور سلائیڈز',
    plotSelectorLabel: 'تھر / پارکر علاقہ منتخب کریں',
    weatherLabel: 'مکمل تھرپارکر موسم',
    kpiStressTitle: 'فصل کے دباؤ کی سطح',
    kpiYieldTitle: 'متوقع پیداوار (80% حد)',
    kpiYieldInterval: '80% پیشگوئی کا دائرہ',
    kpiMoistureTitle: 'مٹی کی نمی (30 سینٹی میٹر)',
    kpiSaviTitle: 'سیٹلائٹ SAVI انڈیکس',
    kpiSaviSub: 'ریتلی زمین کے لیے درست سبزہ انڈیکس',
    mapTitle: 'مکمل تھرپارکر (تھر + پارکر) کے علاقے',
    mapSubtitle: 'تفصیلی ٹیلی میٹری دیکھنے کے لیے کسی بھی تعلقہ پر کلک کریں',
    mapSector: 'تھرپارکر · 10 مساوی علاقے',
    chartTitle: '14 روزہ ملٹی موڈل فیوژن رجحان',
    chartSubtitle: 'مٹی کی نمی سیٹلائٹ انڈیکس گرنے سے کئی دن پہلے خبردار کر دیتی ہے',
    chartEarlyLead: 'پیشگی اطلاع کا وقت: 6 تا 10 دن',
    simTitle: 'موسمی منظرنامہ سمیولیٹر',
    simSubtitle: 'بارش، نمی، درجہ حرارت یا سنسر بندش تبدیل کر کے لائیو ماڈل نتیجہ دیکھیں۔',
    simReset: 'اصل حالت بحال کریں',
    simRainfall: '14 دن کی مجموعی بارش',
    simMoisture: 'مٹی کی نمی (سمیولیٹڈ سنسر)',
    simTemp: 'زیادہ سے زیادہ درجہ حرارت',
    simCloudMask: 'بادلوں کی وجہ سے سیٹلائٹ ڈیٹا منقطع کریں',
    simSensorDropout: 'مٹی کے سنسر کی بندش ٹیسٹ کریں',
    simConfidence: 'ماڈل کا اعتماد',
    driversTitle: 'دباؤ کی بنیادی وجوہات',
    advisoryTitle: 'کسان کے لیے عملی مشورہ',
    advisorySubtitle: 'کم نیٹ ورک پر ایس ایم ایس اور واٹس ایپ پیغام کے لیے تیار',
    copyAlert: 'واٹس ایپ الرٹ کاپی کریں',
    copiedToast: 'پیغام کلپ بورڈ پر کاپی ہو گیا!',
    triageTitle: 'جیمینی 2-اسٹیپ ایجنٹک پتوں کی تشخیص',
    triageSubtitle: 'پتے کی تصویر اپلوڈ کریں یا فوری ڈیمو نمونہ منتخب کر کے بیماری اور علاج جانیں۔',
    triageCropLabel: 'فصل منتخب کریں',
    triageUploadTitle: 'پتے کی تصویر اپلوڈ کریں (JPG / PNG، زیادہ سے زیادہ 10 MB)',
    triageUploadHint: 'کیمرہ یا گیلری سے تصویر منتخب کریں یا یہاں ڈراپ کریں',
    triageSamplesTitle: 'فوری ڈیمو کے لیے نمونہ پتے',
    triageAnalyzeBtn: 'اے آئی تشخیص شروع کریں',
    triageAnalyzing: 'تشخیصی اور مشاورتی ایجنٹ کام کر رہے ہیں...',
    triageStep1: 'مرحلہ 1 · تشخیصی ایجنٹ (وژن + مقامی موسم)',
    triageStep2: 'مرحلہ 2 · مشاورتی / ہنگامی ایجنٹ',
    triageMicroclimateLabel: 'شامل کردہ تھر موسمی سیاق',
    triageDisambiguationTitle: 'خشکی بمقابلہ کیڑوں کی پہچان',
    triageRemedies: '3 کم لاگت نامیاتی / مقامی علاج',
    triageEscalation: 'زرعی توسیع افسر کے لیے فوری الرٹ',
    triageCopyWhatsapp: 'واٹس ایپ الرٹ کاپی کریں',
    auditTitle: 'اوور فٹنگ سے پاک ماڈل تصدیق',
    auditSubtitle: '2018 تا 2025 کے علیحدہ پلاٹس اور سیزنز پر ماڈل کی جانچ',
    teamTitle: 'پروجیکٹ ٹیم — ایگری سینس تھر',
    teamSubtitle: 'تھرپارکر اور خشک سندھ کے کسانوں کی مدد کے لیے تیار کردہ',
    teamLeaderRole: 'ٹیم لیڈر',
    teamMemberRole: 'ٹیم ممبر',
    crops: {
      Guar: 'گوار (Guar)',
      Bajra: 'باجرہ (Bajra)',
      Sesame: 'تل (Sesame)',
      Castor: 'ارنڈی (Castor)',
    },
    stress: {
      Healthy: 'صحت مند',
      'Mild Drought Risk': 'ہلکی خشکی کا خدشہ',
      'Severe Drought Stress': 'شدید خشکی کا دباؤ',
      'Suspected Pest Anomaly': 'کیڑوں کے حملے کا شبہ',
    },
  },
  sd: {
    appName: 'ايگري سينس ٿر',
    appSubtitle: 'فصل جي دٻاءُ، پيداوار جي اڳڪٿي ۽ AI پنن جي چڪاس · پورو ٿرپارڪر (ٿر + پارڪر)، سنڌ',
    navTelemetry: 'فيلڊ ٽيلي ميٽري',
    navTriage: 'AI پنن جي چڪاس',
    navAudit: 'ماڊل ۽ ٽيم',
    navPrdSlides: 'PRD ۽ سلائيڊس',
    plotSelectorLabel: 'ٿر / پارڪر علائقو چونڊيو',
    weatherLabel: 'سڄي ٿرپارڪر جي موسم',
    kpiStressTitle: 'فصل جي دٻاءُ جي سطح',
    kpiYieldTitle: 'متوقع پيداوار (80% حد)',
    kpiYieldInterval: '80% اڳڪٿي جو دائرو',
    kpiMoistureTitle: 'زمين جي نمي (30 سينٽي ميٽر)',
    kpiSaviTitle: 'سيٽلائيٽ SAVI انڊيڪس',
    kpiSaviSub: 'وارياسي زمين لاءِ صحيح ساوڪ انڊيڪس',
    mapTitle: 'ٿرپارڪر (ٿر + پارڪر) جا علائقا',
    mapSubtitle: 'تفصيل ڏسڻ لاءِ ڪنهن به تعلقي تي ڪلڪ ڪريو',
    mapSector: 'ٿرپارڪر · 10 هڪجهڙا علائقا',
    chartTitle: '14 ڏينهن جو ملٽي موڊل فيوزن لاڙو',
    chartSubtitle: 'مٽي جي نمي سيٽلائيٽ انڊيڪس ڪرڻ کان اڳ خبردار ڪري ٿي',
    chartEarlyLead: 'اڳواٽ اطلاع جو وقت: 6 کان 10 ڏينهن',
    simTitle: 'موسمي منظرنامو سميوليٽر',
    simSubtitle: 'برسات، نمي، گرمي يا سينسر بندش تبديل ڪري لائيو اڳڪٿي ڏسو۔',
    simReset: 'اصل حالت بحال ڪريو',
    simRainfall: '14 ڏينهن جي گڏيل برسات',
    simMoisture: 'مٽي جي نمي (سميوليٽڊ سينسر)',
    simTemp: 'وڌ ۾ وڌ گرمي پد',
    simCloudMask: 'ڪڪرن سبب سيٽلائيٽ ڊيٽا بند ڪريو',
    simSensorDropout: 'مٽي سينسر جي بندش چيڪ ڪريو',
    simConfidence: 'ماڊل جو اعتماد',
    driversTitle: 'دٻاءُ جا مکيه سبب',
    advisoryTitle: 'هاريءَ لاءِ عملي رهنمائي',
    advisorySubtitle: 'گهٽ نيٽ ورڪ تي SMS ۽ واٽس ايپ پيغام لاءِ تيار',
    copyAlert: 'واٽس ايپ الرٽ ڪاپي ڪريو',
    copiedToast: 'پيغام ڪلپ بورڊ تي ڪاپي ٿي ويو!',
    triageTitle: 'جيميني 2-اسٽيپ ايجنٽڪ پنن جي چڪاس',
    triageSubtitle: 'پن جو فوٽو اپلوڊ ڪريو يا ڊيمو نمونو چونڊي بيماري ۽ علاج معلوم ڪريو۔',
    triageCropLabel: 'فصل چونڊيو',
    triageUploadTitle: 'پن جو فوٽو اپلوڊ ڪريو (JPG / PNG، وڌ ۾ وڌ 10 MB)',
    triageUploadHint: 'ڪيمرا يا گيلري مان فوٽو چونڊيو يا هتي ڇڏيو',
    triageSamplesTitle: 'فوري ڊيمو لاءِ نموني جا پن',
    triageAnalyzeBtn: 'AI چڪاس شروع ڪريو',
    triageAnalyzing: 'تشخيصي ۽ مشاورتي ايجنٽ ڪم ڪري رهيا آهن...',
    triageStep1: 'مرحلو 1 · تشخيصي ايجنٽ (وژن + مقامي موسم)',
    triageStep2: 'مرحلو 2 · مشاورتي / هنگامي ايجنٽ',
    triageMicroclimateLabel: 'شامل ڪيل ٿر موسمي پسمنظر',
    triageDisambiguationTitle: 'سڪ بمقابله جيتن جي سڃاڻپ',
    triageRemedies: '3 گهٽ خرچ نامياتي / مقامي علاج',
    triageEscalation: 'زرعي آفيسر لاءِ فوري الرٽ',
    triageCopyWhatsapp: 'واٽس ايپ الرٽ ڪاپي ڪريو',
    auditTitle: 'اوور فٽنگ کان پاڪ ماڊل تصديق',
    auditSubtitle: '2018 کان 2025 جي الڳ پلاٽن ۽ موسمن تي ماڊل جي پرک',
    teamTitle: 'پروجيڪٽ ٽيم — ايگري سينس ٿر',
    teamSubtitle: 'ٿرپارڪر ۽ خشڪ سنڌ جي هارين لاءِ تيار ڪيل',
    teamLeaderRole: 'ٽيم ليڊر',
    teamMemberRole: 'ٽيم ميمبر',
    crops: {
      Guar: 'گوار (Guar)',
      Bajra: 'ٻاجھري (Bajra)',
      Sesame: 'تر (Sesame)',
      Castor: 'ارنڊي (Castor)',
    },
    stress: {
      Healthy: 'صحتمند',
      'Mild Drought Risk': 'هلڪي سڪ جو خطرو',
      'Severe Drought Stress': 'شديد سڪ جو دٻاءُ',
      'Suspected Pest Anomaly': 'جيتن جي حملي جو شڪ',
    },
  },
};
