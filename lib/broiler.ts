// بيانات وإرشادات دورة التسمين.
// الأرقام استرشادية: أهداف السلالة تحت ظروف مثالية، والنتائج في الحقل غالباً أقل.
import { breedInfo, isLayer } from "./breeds.ts";
import { layerStd, layerLightHours, layerTempRange, layerFeedPhase, weekOf } from "./layers.ts";

/** الأرقام اللي بتظهر للمربي: أرقام 0-9 زي ما بيقراها على شكارة العلف والميزان */
export function ar(text: string): string {
  return text;
}

export type Breed = string;

export interface VaccineItem {
  id: string;
  day: number;
  name: string;
  method: string;
  note?: string;
}

export interface DailyLog {
  day: number; // عمر الدورة يوم كام
  deaths: number;
  feedKg?: number;
  waterL?: number;
  avgWeightG?: number;
  /** الحرارة جوه العنبر عند مستوى الطيور */
  tempC?: number;
  /** البياض: عدد البيض اللي اتجمع النهارده */
  eggs?: number;
  note?: string;
}

export interface Round {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD = يوم 1 (يوم وصول الكتاكيت)
  chicks: number;
  breed: Breed;
  marketDay: number;
  programId?: string;
  vaccines: VaccineItem[];
  doneVaccines: string[];
  doneTasks: Record<string, string[]>; // day -> task ids
  logs: DailyLog[];
  /** مصاريف وإيرادات الدورة */
  money?: MoneyItem[];
  /** العلف اللي دخل العنبر */
  feedIn?: FeedIn[];
  /** الأدوية والعلاجات */
  meds?: MedCourse[];
  /** وزن البيع المستهدف بالجرام */
  goalWeightG?: number;
  /** الدورة خلصت: اتباعت أو اتلغت. البيانات بتفضل محفوظة */
  endedOn?: string;
  endReason?: "sold" | "cancelled";
  endNote?: string;
  /** عمر الطيور (باليوم) يوم ما وصلت، لو مش كتاكيت عمر يوم */
  startAgeDay?: number;
  /** مهام اتضافت من خطة النهارده */
  extraTasks?: Record<number, { id: string; text: string }[]>;
}

export type MoneyCat = "chicks" | "feed" | "meds" | "litter" | "fuel" | "labor" | "rent" | "other" | "sale" | "eggs";
export interface MoneyItem {
  id: string;
  date: string; // YYYY-MM-DD
  kind: "expense" | "income";
  cat: MoneyCat;
  amount: number; // جنيه
  note?: string;
  /** للبيع: عدد الطيور والوزن الكلي، أو عدد أطباق البيض */
  trays?: number;
  birds?: number;
  kg?: number;
}
export interface FeedIn {
  id: string;
  date: string;
  kg: number;
  company?: string;
  phase?: string;
  pricePerTon?: number;
}
export interface MedCourse {
  id: string;
  startDay: number;
  days: number;
  name: string;
  reason?: string;
  /** فترة السحب قبل الذبح بالأيام */
  withdrawalDays?: number;
  /** مضاد حيوي (عشان نفكّر بالبروبيوتيك بعده) */
  antibiotic?: boolean;
}

// البرنامج الأساسي (للتوافق مع الكود القديم)، والبرامج كلها في programs.ts
export const DEFAULT_VACCINES: VaccineItem[] = [
  { id: "v1", day: 1, name: "نيوكاسل + برونكيت (حي)", method: "رش في المفرخ غالباً", note: "اتأكد من شهادة المفرخ: إيه اللي اتعمل للكتكوت قبل ما يوصلك." },
  { id: "v2", day: 7, name: "نيوكاسل + أنفلونزا H5 (ميت/زيتي)", method: "حقن تحت جلد الرقبة", note: "مع جرعة نيوكاسل حي (تقطير أو مياه شرب) حسب البرنامج." },
  { id: "v3", day: 13, name: "جمبورو (متوسط بلس)", method: "مياه شرب", note: "أفضل توقيت يتحدد بقياس مناعة الأمهات (ELISA). ما بين يوم 12 و16 غالباً." },
  { id: "v4", day: 19, name: "نيوكاسل منشط (لاسوتا أو كلون)", method: "مياه شرب" },
];

export const STANDARD_TASKS: { id: string; text: string }[] = [
  { id: "t-water", text: "اتأكد إن المساقي شغالة ونضيفة والمياه متاحة طول الوقت" },
  { id: "t-feed", text: "لفّ على العلافات وتأكد إن العلف موجود ومش مبلول" },
  { id: "t-temp", text: "اقرا الحرارة عند مستوى الكتاكيت وشوف توزيعها (متجمعة = برد، فاتحة بقها = حر)" },
  { id: "t-dead", text: "شيل النافق فوراً وسجّل العدد" },
  { id: "t-litter", text: "افحص الفرشة: لو مبلولة أو فيها ريحة نشادر، غيّر المبلول وحسّن التهوية" },
];

function dayTasks(day: number, vaccines: VaccineItem[]): { id: string; text: string }[] {
  const t: { id: string; text: string }[] = [];
  if (day === 1) {
    t.push({ id: "d1-prep", text: "سخّن العنبر قبل وصول الكتاكيت بـ 24 ساعة (الأرضية مش أقل من 28°)" });
    t.push({ id: "d1-count", text: "عدّ الكتاكيت وافحص عينة: نشاط، سرة مقفولة، رجلين مش جافة" });
  }
  if (day === 2) t.push({ id: "d2-crop", text: "افحص الحوصلة لعينة 50 كتكوت: لازم 95% منهم حوصلتهم مليانة وطرية" });
  if (day === 4) t.push({ id: "d4-space", text: "وسّع مساحة الحضانة والعلافات تدريجياً" });
  if (day === 7 || day === 14 || day === 21 || day === 28 || day === 35)
    t.push({ id: `w${day}`, text: "وزّن عينة عشوائية (50 طائر على الأقل من أماكن مختلفة) وسجّل المتوسط" });
  
  for (const v of vaccines) {
    if (v.day === day + 1)
      t.push({ id: `pre-${v.id}`, text: `بكرة تحصين: ${v.name}. جهّز اللقاح والتبريد، وأوقف الكلور/المطهرات في المياه قبلها بـ 24 ساعة لو لقاح حي` });
    if (v.day === day && /مياه/.test(v.method))
      t.push({ id: `thirst-${v.id}`, text: "عطّش الطيور ساعة لساعتين قبل اللقاح (أقل في الحر)، وخلّي اللقاح يخلص في ساعتين" });
  }
  return t;
}

function layerTasks(day: number): { id: string; text: string }[] {
  const t: { id: string; text: string }[] = [];
  const w = weekOf(day);
  if (w >= 18) t.push({ id: "egg-collect", text: "اجمع البيض 3 مرات على الأقل في اليوم، وافصل المكسور والوسخ، وسجّل العدد" });
  if (day % 7 === 0 && w <= 30) t.push({ id: `lw${w}`, text: "وزّن عينة 50–100 طائر من أماكن مختلفة، وشوف التجانس: أكتر من 80% منهم في حدود ±10% من المتوسط" });
  if (layerLightHours(day + 1) !== layerLightHours(day)) t.push({ id: `light-${day + 1}`, text: `من بكرة الإضاءة ${layerLightHours(day + 1)} ساعة في اليوم` });
  if (w === 16 && day % 7 === 1) t.push({ id: "pre-lay", text: "جهّز للنقل لعنبر الإنتاج قبل ما البيض يبدأ: علف قبل البياض، وبيوت البيض أو الأقفاص جاهزة" });
  return t;
}

export function tasksForDay(day: number, vaccines: VaccineItem[], breed?: Breed) {
  const extra = isLayer(breed) ? [...dayTasks(day, vaccines).filter((x) => !/^w\d/.test(x.id)), ...layerTasks(day)] : dayTasks(day, vaccines);
  const next = feedPhase(day + 1, breed).name;
  if (day > 1 && next !== feedPhase(day, breed).name) {
    extra.push({ id: `feed-${next}`, text: `من بكرة ابدأ تحويل تدريجي لعلف ال${next} (اخلط القديم بالجديد على 2-3 أيام)` });
  }
  return [...STANDARD_TASKS, ...extra];
}

// حرارة العنبر عند مستوى الطيور (°م)
export function targetTempRange(day: number, breed?: Breed): [number, number] {
  if (isLayer(breed)) return layerTempRange(day);
  if (day <= 3) return [32, 33];
  if (day <= 7) return [30, 31];
  if (day <= 14) return [28, 29];
  if (day <= 21) return [25, 26];
  if (day <= 28) return [23, 24];
  return [20, 22];
}
export function targetTemp(day: number, breed?: Breed): string {
  const [lo, hi] = targetTempRange(day, breed);
  return `${lo}–${hi}°`;
}

export function lighting(day: number, breed?: Breed): string {
  if (isLayer(breed)) {
    const h = layerLightHours(day), w = weekOf(day);
    if (w >= 6 && w <= 15) return "12 ساعة نور ثابتة (ما تزودش النور في التربية)";
    if (w >= 16 && w <= 21) return `${h} ساعة نور (بنزوّد نص ساعة كل أسبوع)`;
    return `${h} ساعة نور`;
  }
  if (day <= 7) return ar("23 ساعة نور + ساعة ضلمة");
  return ar("18–20 ساعة نور، ومش أقل من 4 ساعات ضلمة");
}

/** عمر مكافئ لفراخ بيضاء سريعة النمو: السلالات البطيئة بتوصل لنفس المرحلة متأخر */
function effDay(day: number, breed?: Breed) {
  return day * breedInfo(breed).speed;
}

export function feedPhase(day: number, breed?: Breed): { name: string; protein: string } {
  if (isLayer(breed)) return layerFeedPhase(day);
  const slow = breedInfo(breed).speed < 0.9;
  const d = effDay(day, breed);
  if (d <= 10) return { name: "بادي", protein: ar(slow ? "بروتين 20–21%" : "بروتين 22–23%") };
  if (d <= 24) return { name: "نامي", protein: ar(slow ? "بروتين 18–19%" : "بروتين 21–22%") };
  return { name: "ناهي", protein: ar(slow ? "بروتين 17–18%" : "بروتين 19–20%") };
}

// متوسط الوزن المستهدف (جم) واستهلاك العلف اليومي للطائر (جم): تقديرات تقريبية لسلالات التسمين الحديثة
const WEIGHT_POINTS: [number, number][] = [
  [0, 42], [7, 190], [14, 500], [21, 960], [28, 1550], [35, 2150], [42, 2750], [49, 3300],
];
const FEED_POINTS: [number, number][] = [
  [1, 12], [7, 35], [14, 75], [21, 120], [28, 160], [35, 195], [42, 220], [49, 235],
];

function interp(points: [number, number][], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

export function targetWeightG(day: number, breed?: Breed): number {
  if (isLayer(breed)) return breedInfo(breed).std === "brown" ? layerStd(day).bodyG : 0;
  return Math.round(interp(WEIGHT_POINTS, effDay(day, breed)));
}

export function dailyFeedPerBirdG(day: number, breed?: Breed): number {
  if (isLayer(breed)) return breedInfo(breed).std === "none" ? 0 : layerStd(day).feedG;
  return Math.round(interp(FEED_POINTS, effDay(day, breed)));
}

// ---------- حسابات الدورة ----------

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** عمر الدورة: يوم الوصول = يوم 1 */
export function roundDay(startDate: string, now = new Date()): number {
  const start = parseDate(startDate);
  const today = parseDate(todayISO(now));
  return Math.round((today.getTime() - start.getTime()) / 86400000) + 1;
}

export function dateForDay(startDate: string, day: number): Date {
  const d = parseDate(startDate);
  d.setDate(d.getDate() + day - 1);
  return d;
}

export interface RoundStats {
  totalDeaths: number;
  alive: number;
  mortalityPct: number;
  totalFeedKg: number;
  lastWeightG?: number;
  lastWeightDay?: number;
  fcr?: number;
}

export function computeStats(r: Round): RoundStats {
  const totalDeaths = r.logs.reduce((s, l) => s + (l.deaths || 0), 0);
  const alive = Math.max(0, r.chicks - totalDeaths);
  const totalFeedKg = r.logs.reduce((s, l) => s + (l.feedKg || 0), 0);
  const weighed = [...r.logs].filter((l) => l.avgWeightG && l.avgWeightG > 0).sort((a, b) => b.day - a.day)[0];
  let fcr: number | undefined;
  if (weighed && totalFeedKg > 0 && alive > 0) {
    const feedUpToWeigh = r.logs.filter((l) => l.day <= weighed.day).reduce((s, l) => s + (l.feedKg || 0), 0);
    const gainKg = (alive * (weighed.avgWeightG! - 42)) / 1000;
    if (gainKg > 0 && feedUpToWeigh > 0) fcr = Math.round((feedUpToWeigh / gainKg) * 100) / 100;
  }
  return {
    totalDeaths,
    alive,
    mortalityPct: r.chicks > 0 ? (totalDeaths / r.chicks) * 100 : 0,
    totalFeedKg,
    lastWeightG: weighed?.avgWeightG,
    lastWeightDay: weighed?.day,
    fcr,
  };
}

export type AlertLevel = "danger" | "warn";
export interface Alert {
  level: AlertLevel;
  text: string;
  diagnose?: boolean;
}

/** تنبيهات بناءً على سجل يوم معيّن ومقارنته باليوم اللي قبله */
export function alertsFor(r: Round, day: number): Alert[] {
  const alerts: Alert[] = [];
  const log = r.logs.find((l) => l.day === day);
  if (!log) return alerts;
  const deathsBefore = r.logs.filter((l) => l.day < day).reduce((s, l) => s + (l.deaths || 0), 0);
  const aliveStart = Math.max(1, r.chicks - deathsBefore);
  const dailyPct = (log.deaths / aliveStart) * 100;

  const layer = isLayer(r.breed);
  if (layer && day > 21) {
    if (dailyPct >= 0.15) alerts.push({ level: "danger", text: ar(`نفوق النهارده ${dailyPct.toFixed(2)}% من القطيع، ده عالي جداً للبياض. افحص فوراً واتواصل مع دكتور.`), diagnose: true });
    else if (dailyPct >= 0.05) alerts.push({ level: "warn", text: ar(`نفوق النهارده ${dailyPct.toFixed(2)}%، أعلى من الطبيعي للبياض (حوالي 0.02% في اليوم). تابع بكرة كويس.`), diagnose: true });
  } else if (day > 7 && dailyPct >= 0.3) {
    alerts.push({ level: "danger", text: ar(`نفوق النهارده ${dailyPct.toFixed(2)}% من القطيع، ده عالي جداً بعد الأسبوع الأول. افحص فوراً واتواصل مع دكتور.`), diagnose: true });
  } else if (day > 7 && dailyPct >= 0.1) {
    alerts.push({ level: "warn", text: ar(`نفوق النهارده ${dailyPct.toFixed(2)}%، أعلى من الطبيعي (أقل من 0.1% يومياً بعد الأسبوع الأول). تابع بكرة كويس.`), diagnose: true });
  } else if (day <= 7 && dailyPct >= 0.5) {
    alerts.push({ level: "warn", text: ar(`نفوق الأسبوع الأول عالي (${dailyPct.toFixed(2)}% النهارده). راجع الحرارة والمياه وجودة الكتكوت والسرة.`), diagnose: true });
  }

  const prev = r.logs.find((l) => l.day === day - 1);
  if (prev && prev.deaths >= 0 && log.deaths >= Math.max(5, prev.deaths * 2) && day > 3) {
    alerts.push({ level: "danger", text: ar(`النفوق اتضاعف عن امبارح (${prev.deaths} ← ${log.deaths}). ده ممكن يكون بداية مرض.`), diagnose: true });
  }
  if (prev?.waterL && log.waterL && log.waterL < prev.waterL * 0.85) {
    alerts.push({ level: "warn", text: ar("شرب المياه قلّ أكتر من 15% عن امبارح. قلة الشرب غالباً أول علامة للمرض، قبل ما النفوق يزيد."), diagnose: true });
  }
  if (prev?.feedKg && log.feedKg && log.feedKg < prev.feedKg * 0.85) {
    alerts.push({ level: "warn", text: ar("استهلاك العلف قلّ أكتر من 15% عن امبارح. اتأكد إن العلف متاح، ولو متاح يبقى الطيور مش بتاكل."), diagnose: true });
  }
  if (layer && prev?.eggs && log.eggs != null && weekOf(day) >= 22 && log.eggs < prev.eggs * 0.9) {
    alerts.push({ level: "danger", text: ar(`البيض قلّ ${Math.round((1 - log.eggs / prev.eggs) * 100)}% عن امبارح (${prev.eggs} ← ${log.eggs}). ممكن يكون نيوكاسل أو برونكيت أو EDS أو حر أو مشكلة في العلف أو المية.`), diagnose: true });
  }
  if (layer && log.eggs != null && breedInfo(r.breed).std !== "none" && weekOf(day) >= 24) {
    const hd = (log.eggs / aliveStart) * 100, std = layerStd(day).henDay;
    if (hd < std - 10) alerts.push({ level: "warn", text: ar(`الإنتاج النهارده ${hd.toFixed(1)}% والمعيار في العمر ده حوالي ${std.toFixed(0)}%. راجع الإضاءة والعلف والمية والحرارة.`) });
  }
  if (targetWeightG(day, r.breed) > 0 && log.avgWeightG && log.avgWeightG < targetWeightG(day, r.breed) * 0.85) {
    alerts.push({ level: "warn", text: ar(`الوزن (${log.avgWeightG} جم) أقل من المستهدف التقريبي (${targetWeightG(day, r.breed)} جم) بأكتر من 15%. راجع جودة العلف والحرارة والكثافة.`) });
  }
  return alerts;
}

// ---------- البياض ----------
export interface EggSummary { henDay?: number; std?: number; eggsToday?: number; lastDay?: number; totalEggs: number; perHen: number; feedPerEggG?: number }

export function eggSummary(r: Round, day = roundDay(r.startDate)): EggSummary {
  const withEggs = r.logs.filter((l) => l.eggs != null).sort((a, b) => b.day - a.day);
  const last = withEggs.find((l) => l.day <= day);
  const totalEggs = withEggs.reduce((s, l) => s + (l.eggs || 0), 0);
  const alive = computeStats(r).alive;
  let henDay: number | undefined, std: number | undefined;
  if (last) {
    const aliveThen = Math.max(1, r.chicks - r.logs.filter((l) => l.day < last.day).reduce((s, l) => s + l.deaths, 0));
    henDay = (last.eggs! / aliveThen) * 100;
    std = breedInfo(r.breed).std === "none" ? undefined : layerStd(last.day).henDay;
  }
  const feedOnEggDays = withEggs.reduce((s, l) => s + (l.feedKg || 0), 0);
  return {
    henDay, std, eggsToday: last?.eggs, lastDay: last?.day, totalEggs,
    perHen: alive > 0 ? totalEggs / r.chicks : 0,
    feedPerEggG: totalEggs > 0 && feedOnEggDays > 0 ? (feedOnEggDays * 1000) / totalEggs : undefined,
  };
}

/** عمر بالأسابيع للبياض، وبالأيام للتسمين */
export function ageLabel(day: number, breed?: Breed): string {
  if (day < 1) return "لسه";
  return isLayer(breed) ? `أسبوع ${weekOf(day)}` : `يوم ${day}`;
}
