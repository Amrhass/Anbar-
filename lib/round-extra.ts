// حسابات الدورة: التوقع، الفلوس، المخزن، الأدوية. كلها حسابات بحتة عشان تتختبر.
import { type Round, type MoneyCat, computeStats, targetWeightG, roundDay } from "./broiler.ts";
import { breedInfo, isLayer } from "./breeds.ts";

export const MONEY_CATS: { id: MoneyCat; label: string; kind: "expense" | "income" }[] = [
  { id: "chicks", label: "كتاكيت", kind: "expense" },
  { id: "feed", label: "علف", kind: "expense" },
  { id: "meds", label: "أدوية وتحصينات", kind: "expense" },
  { id: "litter", label: "فرشة", kind: "expense" },
  { id: "fuel", label: "غاز وكهربا وسولار", kind: "expense" },
  { id: "labor", label: "عمالة", kind: "expense" },
  { id: "rent", label: "إيجار", kind: "expense" },
  { id: "other", label: "حاجات تانية", kind: "expense" },
  { id: "sale", label: "بيع فراخ", kind: "income" },
  { id: "eggs", label: "بيع بيض", kind: "income" },
];
export const catLabel = (c: MoneyCat) => MONEY_CATS.find((x) => x.id === c)?.label ?? c;

/** وزن البيع الافتراضي حسب السلالة */
export function defaultGoalG(breed?: string): number {
  const b = breedInfo(breed);
  return b && b.speed < 0.8 ? 1600 : 2000;
}

/** الوزن المتوقع في يوم معيّن بناءً على آخر وزنة (نفس نسبة الانحراف عن المستهدف) */
export function projectedWeightG(r: Round, day: number): number | null {
  const s = computeStats(r);
  if (!s.lastWeightG || !s.lastWeightDay || !targetWeightG(s.lastWeightDay, r.breed)) return null;
  const ratio = s.lastWeightG / targetWeightG(s.lastWeightDay, r.breed);
  return Math.round(targetWeightG(day, r.breed) * ratio);
}

/** أول يوم متوقع توصل فيه لوزن البيع */
export function forecastDay(r: Round, goalG = r.goalWeightG ?? defaultGoalG(r.breed)): { day: number; ratio: number } | null {
  if (isLayer(r.breed)) return null;
  const s = computeStats(r);
  if (!s.lastWeightG || !s.lastWeightDay) return null;
  const ratio = s.lastWeightG / targetWeightG(s.lastWeightDay, r.breed);
  if (s.lastWeightG >= goalG) return { day: s.lastWeightDay, ratio };
  for (let d = s.lastWeightDay + 1; d <= 90; d++) {
    if (targetWeightG(d, r.breed) * ratio >= goalG) return { day: d, ratio };
  }
  return null;
}

export interface MoneySummary {
  expenses: number;
  income: number;
  net: number;
  byCat: { cat: MoneyCat; amount: number }[];
  feedFromStock: number;
  perBirdAlive: number;
  costPerKgFeed?: number;
}

/** الفلوس: المصاريف المسجلة + تمن العلف اللي دخل (لو مكتوب سعره) */
export function moneySummary(r: Round): MoneySummary {
  const items = r.money ?? [];
  const feedFromStock = (r.feedIn ?? []).reduce((s, f) => s + (f.pricePerTon ? (f.kg / 1000) * f.pricePerTon : 0), 0);
  const map = new Map<MoneyCat, number>();
  for (const m of items) if (m.kind === "expense") map.set(m.cat, (map.get(m.cat) ?? 0) + m.amount);
  if (feedFromStock) map.set("feed", (map.get("feed") ?? 0) + feedFromStock);
  const expenses = [...map.values()].reduce((a, b) => a + b, 0);
  const income = items.filter((m) => m.kind === "income").reduce((s, m) => s + m.amount, 0);
  const alive = computeStats(r).alive;
  return {
    expenses,
    income,
    net: income - expenses,
    byCat: [...map.entries()].map(([cat, amount]) => ({ cat, amount })).sort((a, b) => b.amount - a.amount),
    feedFromStock,
    perBirdAlive: alive > 0 ? expenses / alive : 0,
  };
}

/** المخزن: اللي دخل − اللي اتسجل إنه اتاكل */
export function feedStock(r: Round, now = new Date()) {
  const inKg = (r.feedIn ?? []).reduce((s, f) => s + f.kg, 0);
  const usedKg = r.logs.reduce((s, l) => s + (l.feedKg || 0), 0);
  const left = inKg - usedKg;
  // متوسط آخر 3 أيام مسجلة
  const recent = [...r.logs].filter((l) => l.feedKg).sort((a, b) => b.day - a.day).slice(0, 3);
  const perDay = recent.length ? recent.reduce((s, l) => s + (l.feedKg || 0), 0) / recent.length : 0;
  const daysLeft = perDay > 0 && left > 0 ? Math.floor(left / perDay) : null;
  void now;
  return { inKg, usedKg, left, perDay, daysLeft, bags: left / 50 };
}

/** الأدوية الشغالة النهارده، وتحذير السحب قبل البيع */
export function medStatus(r: Round, day = roundDay(r.startDate), saleDay = r.marketDay) {
  const meds = r.meds ?? [];
  const active = meds.filter((m) => day >= m.startDay && day < m.startDay + m.days);
  const conflicts = meds
    .filter((m) => m.withdrawalDays && m.startDay + m.days - 1 + m.withdrawalDays > saleDay)
    .map((m) => ({ med: m, clearDay: m.startDay + m.days - 1 + (m.withdrawalDays ?? 0) }));
  return { active, conflicts };
}
