// مساعد تشخيص مبدئي بالأعراض لأمراض فراخ التسمين الشائعة في مصر.
// ده ترتيب احتمالات بيساعد المربي يعرف يتصرف إزاي ويوصف الحالة للدكتور، ومش بديل للتشريح والمعمل.

export type SymptomGroup = "general" | "resp" | "nervous" | "digestive" | "pm";

export interface Symptom {
  id: string;
  label: string;
  group: SymptomGroup;
}

export const GROUP_LABELS: Record<SymptomGroup, string> = {
  general: "علامات عامة",
  resp: "التنفس",
  nervous: "الأعصاب والحركة",
  digestive: "الزرق (السبلة)",
  pm: "الصفة التشريحية (لو فتحت طائر نافق)",
};

export const SYMPTOMS: Symptom[] = [
  { id: "lethargy", label: "خمول وريش منفوش وتجمّع", group: "general" },
  { id: "low_feed", label: "قلة أكل", group: "general" },
  { id: "low_water", label: "قلة شرب مفاجئة", group: "general" },
  { id: "cyanosis", label: "ازرقاق العرف والدلايات", group: "general" },
  { id: "face_swelling", label: "تورم الوش أو الراس", group: "general" },
  { id: "shank_hem", label: "نزيف أو احمرار تحت جلد الرجلين", group: "general" },
  { id: "vent_pecking", label: "الطيور بتنقر فتحة المجمع لبعضها", group: "general" },
  { id: "belly_swollen", label: "انتفاخ البطن (البطن مليانة مية)", group: "general" },
  { id: "panting", label: "فتح المنقار ونهجان والجناحات مفرودة", group: "general" },
  { id: "poor_growth", label: "ضعف نمو وعدم تجانس الأوزان", group: "general" },

  { id: "rales", label: "خرفشة أو كحة أو عطس", group: "resp" },
  { id: "nasal", label: "إفرازات من المناخير أو العين", group: "resp" },
  { id: "gasping", label: "صعوبة تنفس ومدّ الرقبة", group: "resp" },

  { id: "neck_twist", label: "لفّ الرقبة أو رعشة أو مشي في دواير", group: "nervous" },
  { id: "paralysis", label: "شلل أو مش قادر يقف", group: "nervous" },

  { id: "green_diarrhea", label: "إسهال أخضر", group: "digestive" },
  { id: "white_diarrhea", label: "إسهال أبيض مائي", group: "digestive" },
  { id: "bloody_diarrhea", label: "إسهال فيه دم أو بني محمر", group: "digestive" },
  { id: "dark_diarrhea", label: "زرق غامق أو أسود ريحته وحشة", group: "digestive" },
  { id: "wet_litter", label: "الفرشة مبلولة زيادة", group: "digestive" },

  { id: "pm_proventriculus", label: "نزيف في المعدة الغدية", group: "pm" },
  { id: "pm_intestine_hem", label: "نزيف أو قرح في الأمعاء أو اللوزتين الأعوريتين", group: "pm" },
  { id: "pm_bursa", label: "غدة فابريشيوس متضخمة أو فيها نزيف أو صفرا جيلاتينية", group: "pm" },
  { id: "pm_muscle_hem", label: "نزيف في عضلات الفخذ والصدر", group: "pm" },
  { id: "pm_kidney", label: "كلى متضخمة وباهتة وفيها أملاح بيضا", group: "pm" },
  { id: "pm_ceca_blood", label: "الأعور منفوخ ومليان دم", group: "pm" },
  { id: "pm_fibrin", label: "غشاء أبيض (فيبرين) على القلب والكبد", group: "pm" },
  { id: "pm_airsac", label: "أكياس هوائية معكّرة أو فيها جبن", group: "pm" },
  { id: "pm_trachea", label: "مخاط أو نزيف أو سدادات في القصبة الهوائية", group: "pm" },
  { id: "pm_fluid", label: "سوايل صفرا في البطن والقلب متضخم", group: "pm" },
  { id: "pm_intestine_ballooned", label: "أمعاء منفوخة وجدارها رقيق وسهل يتقطع وفيها غشاء", group: "pm" },
];

export type MortalityPattern = "low" | "moderate" | "sudden_high";

export const MORTALITY_LABELS: Record<MortalityPattern, string> = {
  low: "بسيط وعادي",
  moderate: "زايد تدريجياً",
  sudden_high: "عالي ومفاجئ",
};

export interface Disease {
  id: string;
  name: string;
  nameEn: string;
  minDay: number;
  maxDay: number;
  weights: Record<string, number>; // symptom id -> weight
  mortality: Partial<Record<MortalityPattern, number>>;
  keySigns: string;
  actions: string[];
  notifiable?: boolean;
}

export const DISEASES: Disease[] = [
  {
    id: "nd",
    name: "نيوكاسل",
    nameEn: "Newcastle disease",
    minDay: 1,
    maxDay: 60,
    weights: {
      rales: 2, gasping: 2, nasal: 1, neck_twist: 4, paralysis: 2, green_diarrhea: 4,
      lethargy: 1, low_feed: 1, low_water: 1, face_swelling: 1,
      pm_proventriculus: 4, pm_intestine_hem: 3, pm_trachea: 2,
    },
    mortality: { sudden_high: 3, moderate: 1 },
    keySigns: "أعراض تنفسية مع إسهال أخضر، وبعدها لفّ رقبة. في التشريح: نزيف في المعدة الغدية واللوزتين الأعوريتين.",
    actions: [
      "اعزل العنبر تماماً وامنع دخول وخروج الناس والمعدات",
      "ابعت طيور نافقة طازة لمعمل للتأكيد (PCR)",
      "ما تحصّنش قطيع عيان من غير رأي دكتور",
      "مضاد حيوي مش هيعالج الفيروس، والدكتور هو اللي يقرر لو محتاج تغطية للعدوى الثانوية",
    ],
    notifiable: true,
  },
  {
    id: "ai",
    name: "أنفلونزا الطيور",
    nameEn: "Avian influenza (H5 / H9)",
    minDay: 1,
    maxDay: 60,
    weights: {
      cyanosis: 4, face_swelling: 4, shank_hem: 4, rales: 2, gasping: 2, nasal: 2,
      lethargy: 2, low_feed: 1, low_water: 2, green_diarrhea: 1, neck_twist: 1,
      pm_proventriculus: 2, pm_muscle_hem: 1, pm_trachea: 2,
    },
    mortality: { sudden_high: 4, moderate: 2 },
    keySigns: "نفوق عالي ومفاجئ مع ازرقاق العرف وتورم الراس ونزيف تحت جلد الرجلين (H5). النوع H9 غالباً أعراض تنفسية ونفوق متوسط، وبيزيد مع وجود عدوى تانية.",
    actions: [
      "اشتباه أنفلونزا H5 لازم يتبلّغ للطب البيطري في مديريتك فوراً",
      "البس جوانتي وكمامة وانت بتتعامل مع النافق، واغسل إيدك كويس (H5 ممكن يعدي الإنسان)",
      "ما تبيعش ولا تنقل طيور من العنبر لحد ما الحالة تتأكد",
      "اقفل العنبر تماماً وتخلّص من النافق بطريقة آمنة (دفن عميق مع جير)",
    ],
    notifiable: true,
  },
  {
    id: "ibd",
    name: "جمبورو",
    nameEn: "Infectious bursal disease (IBD)",
    minDay: 18,
    maxDay: 45,
    weights: {
      white_diarrhea: 4, vent_pecking: 3, lethargy: 2, low_feed: 1, paralysis: 1,
      pm_bursa: 5, pm_muscle_hem: 4, pm_kidney: 2, pm_proventriculus: 1,
    },
    mortality: { sudden_high: 3, moderate: 2 },
    keySigns: "غالباً من 3 لـ 6 أسابيع. إسهال أبيض مائي وخمول شديد، والنفوق بيعلى 3-4 أيام وبعدين ينزل. في التشريح: غدة فابريشيوس متضخمة أو فيها نزيف، ونزيف في عضلات الفخذ.",
    actions: [
      "وفّر مياه نضيفة طول الوقت، وممكن أملاح وفيتامينات لتقليل الجفاف",
      "قلّل الإجهاد: حرارة مناسبة وتهوية كويسة",
      "القطيع اللي جاله جمبورو مناعته بتضعف، فتابع أي عدوى تانية بعدها",
      "راجع توقيت لقاح الجمبورو في الدورة الجاية مع الدكتور (قياس مناعة الأمهات بـ ELISA)",
    ],
  },
  {
    id: "ib",
    name: "التهاب الشُعب المُعدي (برونكيت)",
    nameEn: "Infectious bronchitis (IB)",
    minDay: 1,
    maxDay: 50,
    weights: {
      rales: 4, nasal: 3, gasping: 2, lethargy: 1, low_feed: 1, wet_litter: 2, white_diarrhea: 1,
      pm_trachea: 3, pm_kidney: 4, pm_airsac: 1,
    },
    mortality: { moderate: 2, low: 1 },
    keySigns: "خرفشة وعطس منتشرين بسرعة في العنبر كله. بعض العُتَر بتصيب الكلى: زرق مائي وكلى متضخمة فيها أملاح.",
    actions: [
      "ظبّط الحرارة والتهوية، والنشادر العالي بيزوّد المشكلة",
      "الدكتور يقرر لو محتاج تغطية للعدوى البكتيرية الثانوية",
      "ابعت عينات لمعمل لتحديد العُترة (فيه عُتَر Variant منتشرة في مصر)",
    ],
  },
  {
    id: "cocci",
    name: "الكوكسيديا",
    nameEn: "Coccidiosis",
    minDay: 12,
    maxDay: 50,
    weights: {
      bloody_diarrhea: 5, wet_litter: 3, lethargy: 2, low_feed: 1, poor_growth: 2,
      pm_ceca_blood: 5, pm_intestine_hem: 3,
    },
    mortality: { moderate: 2, low: 1 },
    keySigns: "إسهال فيه دم أو بني محمر، وفرشة مبلولة. في التشريح: الأعور منفوخ ومليان دم، أو نقط ونزيف في الأمعاء.",
    actions: [
      "غيّر الفرشة المبلولة فوراً وشوف مصدر البلل (مساقي سايبة؟ تهوية؟)",
      "العلاج بمضاد كوكسيديا في المياه بجرعة يحددها الدكتور",
      "اتأكد إن العلف فيه مانع كوكسيديا، واحترم فترة السحب قبل البيع",
    ],
  },
  {
    id: "crd",
    name: "مرض تنفسي مزمن مع كولاي (CRD)",
    nameEn: "Mycoplasma / E. coli complex",
    minDay: 14,
    maxDay: 55,
    weights: {
      rales: 3, nasal: 2, gasping: 1, poor_growth: 2, lethargy: 1, face_swelling: 1,
      pm_fibrin: 5, pm_airsac: 5, pm_trachea: 1,
    },
    mortality: { moderate: 3, low: 1 },
    keySigns: "خرفشة مستمرة ونفوق بيزيد تدريجياً وضعف نمو. في التشريح: غشاء فيبرين أبيض على القلب والكبد، وأكياس هوائية معكّرة.",
    actions: [
      "حسّن التهوية وقلّل النشادر والتراب، دول أهم سبب للتدهور",
      "العلاج بالمضاد الحيوي يكون حسب اختبار الحساسية وبإشراف دكتور، ومع احترام فترة السحب",
      "غالباً فيه فيروس تنفسي ورا المشكلة (نيوكاسل أو برونكيت أو H9)، فلازم يتعمل تشخيص",
    ],
  },
  {
    id: "omph",
    name: "التهاب السُرة وعدوى الأسبوع الأول",
    nameEn: "Omphalitis / early E. coli",
    minDay: 1,
    maxDay: 10,
    weights: {
      lethargy: 3, low_feed: 2, belly_swollen: 2, white_diarrhea: 1, poor_growth: 1,
      pm_fibrin: 3,
    },
    mortality: { moderate: 3, low: 1 },
    keySigns: "نفوق في أول أسبوع، وكتاكيت خاملة وبطنها منفوخة، والسرة ملتهبة أو مش مقفولة، وكيس المح مش ممتص وريحته وحشة.",
    actions: [
      "اتواصل مع المفرخ وبلّغهم: المشكلة غالباً من التفريخ أو النقل",
      "اتأكد من حرارة الحضانة ومن إن الكتاكيت لاقية مياه وعلف بسهولة",
      "الدكتور يقرر المضاد الحيوي المناسب لو لزم",
    ],
  },
  {
    id: "ne",
    name: "التهاب الأمعاء التنكرزي (كلوستريديا)",
    nameEn: "Necrotic enteritis",
    minDay: 14,
    maxDay: 45,
    weights: {
      dark_diarrhea: 4, lethargy: 2, wet_litter: 2, low_feed: 1,
      pm_intestine_ballooned: 5, pm_intestine_hem: 1,
    },
    mortality: { sudden_high: 2, moderate: 2 },
    keySigns: "نفوق مفاجئ لطيور كانت شكلها كويس، وزرق غامق. في التشريح: أمعاء منفوخة وجدارها رقيق وعليها غشاء زي المناشف. غالباً بيجي بعد الكوكسيديا.",
    actions: [
      "علاج سريع بإشراف دكتور، والمرض ده بيستجيب للعلاج لو اتلحق بدري",
      "سيطر على الكوكسيديا وراجع جودة العلف",
      "غيّر الفرشة المبلولة",
    ],
  },
  {
    id: "ascites",
    name: "الاستسقاء",
    nameEn: "Ascites",
    minDay: 21,
    maxDay: 60,
    weights: {
      belly_swollen: 5, cyanosis: 2, gasping: 3, poor_growth: 1,
      pm_fluid: 5,
    },
    mortality: { moderate: 2, low: 2 },
    keySigns: "طيور كبيرة بطنها منفوخة ومليانة سوايل، ونهجان وازرقاق العرف. بيكتر في الجو البارد وقلة التهوية.",
    actions: [
      "حسّن التهوية حتى في البرد، لأن قلة الأكسجين هي السبب الأساسي",
      "قلّل النمو السريع شوية (برنامج إضاءة، تقليل طاقة العلف) بعد استشارة",
      "مرض مش معدي، بس راجع جودة الهوا في العنبر",
    ],
  },
  {
    id: "heat",
    name: "إجهاد حراري",
    nameEn: "Heat stress",
    minDay: 21,
    maxDay: 60,
    weights: {
      panting: 5, low_feed: 2, lethargy: 1,
    },
    mortality: { sudden_high: 3, moderate: 1 },
    keySigns: "نهجان وجناحات مفرودة، ونفوق للطيور الكبيرة التقيلة وقت الضهر والعصر في الحر.",
    actions: [
      "زوّد التهوية فوراً (شفاطات، تبريد بالمية/الخلايا)",
      "مياه باردة نضيفة ومتاحة، وممكن أملاح وفيتامين C",
      "ما تعلفش وقت الحر، اعلف في الأوقات الباردة",
      "قلّل الحركة والإزعاج وقت الحر",
    ],
  },
];

export interface DiagnoseInput {
  day: number;
  symptoms: string[];
  mortality: MortalityPattern;
}

export interface DiagnoseResult {
  disease: Disease;
  score: number;
  strength: "strong" | "medium" | "weak";
  matched: string[];
}

export function diagnose(input: DiagnoseInput): DiagnoseResult[] {
  const chosen = new Set(input.symptoms);
  const results: DiagnoseResult[] = [];
  for (const d of DISEASES) {
    let raw = 0;
    const matched: string[] = [];
    for (const [sid, w] of Object.entries(d.weights)) {
      if (chosen.has(sid)) {
        raw += w;
        matched.push(sid);
      }
    }
    if (raw === 0) continue;
    raw += d.mortality[input.mortality] ?? 0;
    const inAge = input.day >= d.minDay && input.day <= d.maxDay;
    const ageFactor = inAge ? 1 : 0.5;
    // نسبة الأعراض المميزة للمرض اللي ظهرت، مع مكافأة على عدد الأعراض المطابقة
    const maxW = Object.values(d.weights).reduce((a, b) => a + b, 0);
    const coverage = raw / (maxW * 0.5 + 4);
    const score = Math.round(Math.min(1, coverage) * ageFactor * 100);
    results.push({ disease: d, score, strength: "weak", matched });
  }
  results.sort((a, b) => b.score - a.score);
  for (const r of results) {
    r.strength = r.score >= 55 ? "strong" : r.score >= 30 ? "medium" : "weak";
  }
  return results.slice(0, 3);
}

export function symptomLabel(id: string): string {
  return SYMPTOMS.find((s) => s.id === id)?.label ?? id;
}
