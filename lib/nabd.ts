// بورصة الدواجن من نبض المال (nabdmal.com): جدول أسعار منظّم بيتحدّث مرة في اليوم.
// بنقرا 3 صفحات بس (بورصة، بيض، كتاكيت) وبنحتفظ بالنتيجة 3 ساعات، وبنعرض المصدر برابطه.
// كل صفحة ليها تاريخ بيانات لوحدها مكتوب جنب الأسعار ("Data date / تاريخ البيانات")،
// وكل مجموعة أسعار بتتنسب لتاريخ صفحتها، مش لأول وسم time في الصفحة ولا لوقت الجلب.
// لو الصفحة اتغيّرت أو وقعت، الـ API بيرجع للطريقة القديمة (أخبار الجرايد).
import { daysOld, sanitize, type PriceItem, type PriceReport } from "./prices.ts";

export const NABD_NAME = "نبض المال";
export const NABD_BASE = "https://nabdmal.com/en/poultry-prices";
export const NABD_PAGES = { bourse: `${NABD_BASE}/bourse`, eggs: `${NABD_BASE}/eggs`, chicks: `${NABD_BASE}/chicks` } as const;

// صفحة أقدم من كده بنشيل صفوفها بدل ما نعرضها كأنها جديدة
export const NABD_MAX_AGE_DAYS = 3;

const clean = (s: string) =>
  s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/** كل صفوف الجداول: [اسم الصف، ...الخلايا] */
export function tableRows(html: string): string[][] {
  const rows: string[][] = [];
  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => clean(c[1]));
    if (cells.length >= 2) rows.push(cells);
  }
  return rows;
}

const num = (s: string | undefined) => {
  const m = (s ?? "").replace(/,/g, "").match(/^(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?$/);
  return m ? { min: Number(m[1]), max: Number(m[2] ?? m[1]) } : null;
};

// التاريخ المكتوب جنب الأسعار نفسها: "Data date:" أو "تاريخ البيانات:" وبعدها وسم time.
// ممنوع ناخد أول وسم time في الصفحة: فيه وسوم تانية (ساعة الذهب مثلاً) بتدّي تاريخ النهارده حتى لو الأسعار قديمة.
const DATA_DATE_RE = /(?:Data date|تاريخ البيانات)[\s\S]{0,400}?<time[^>]*dateTime="([^"]+)"/;

/** تاريخ البيانات (بتوقيت القاهرة) زي ما هو مكتوب في قسم البورصة، ووقته الأصلي. null لو مش مكتوب */
export function dataDate(html: string): { date: string; iso: string } | null {
  const iso = html.match(DATA_DATE_RE)?.[1];
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return null;
  return { date: d.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }), iso: d.toISOString() };
}

const find = (rows: string[][], name: RegExp) => rows.find((r) => name.test(r[0]));

/** بورصة: المعلن والمنفّذ. بنعرض المدى من المنفّذ للمعلن (63–64) */
export function parseBourse(html: string): PriceItem[] {
  const rows = tableRows(html);
  const out: PriceItem[] = [];
  const add = (key: PriceItem["key"], name: RegExp) => {
    const r = find(rows, name);
    const a = num(r?.[1]), t = num(r?.[2]);
    if (!a || !t) return;
    out.push({ key, min: Math.min(a.min, t.min), max: Math.max(a.min, t.min) });
  };
  add("white_farm", /^White broiler chicken$/i);
  add("sasso_farm", /^Sasso chicken$/i);
  add("baladi_farm", /^Baladi \(native\) chicken$/i);
  add("mothers_farm", /^Spent breeder hens$/i);
  return out;
}

export function parseEggs(html: string): PriceItem[] {
  const r = find(tableRows(html), /^White eggs$/i);
  const lo = num(r?.[1]), hi = num(r?.[2]);
  return lo && hi ? [{ key: "egg_carton", min: Math.min(lo.min, hi.min), max: Math.max(lo.min, hi.min) }] : [];
}

export function parseChicks(html: string): PriceItem[] {
  const rows = tableRows(html);
  const out: PriceItem[] = [];
  const c = num(find(rows, /^Broiler chick . company hatcheries$/i)?.[1]);
  if (c) out.push({ key: "chick_white", ...c });
  const s = num(find(rows, /^Sasso chick$/i)?.[1]);
  if (s) out.push({ key: "chick_sasso", ...s });
  return out;
}

/** يبني التقرير من الـ HTML بتاع الصفحات التلاتة. كل مجموعة بتاخد تاريخ صفحتها، والصفحات القديمة بتتشال */
export function buildReport(bourseHtml: string, eggsHtml: string | null, chicksHtml: string | null, now = new Date()): PriceReport | null {
  const fresh = (d: { date: string } | null) => d !== null && daysOld(d.date, now) <= NABD_MAX_AGE_DAYS && daysOld(d.date, now) >= -1;
  const b = dataDate(bourseHtml);
  if (!fresh(b)) return null;
  const items: PriceItem[] = parseBourse(bourseHtml).map((i) => ({ ...i, date: b!.date }));
  const add = (html: string | null, parse: (h: string) => PriceItem[]) => {
    if (!html) return;
    const d = dataDate(html);
    if (!fresh(d)) return;
    items.push(...parse(html).map((i) => ({ ...i, date: d!.date })));
  };
  add(eggsHtml, parseEggs);
  add(chicksHtml, parseChicks);
  // نفس فلتر الأرقام المنطقية بتاع الطريقة القديمة
  const ok = sanitize({ date: b!.date, items });
  if (!ok || !ok.items.some((i) => i.key === "white_farm")) return null;
  // تاريخ النشر هو التاريخ اللي المصدر نفسه كاتبه، مش وقت الجلب
  return { date: ok.date, items: ok.items, source: { name: NABD_NAME, url: NABD_PAGES.bourse, title: "بورصة الدواجن اليوم", published: b!.iso }, fetchedAt: now.toISOString() };
}

async function get(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; AnbarBot/1.0; +https://anbar-mocha.vercel.app)", "Accept-Language": "en" },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.text();
}

/** null لو صفحة البورصة نفسها وقعت أو قديمة أو الأرقام مش موجودة (والباقي اختياري) */
export async function fetchNabd(): Promise<PriceReport | null> {
  const [b, e, c] = await Promise.allSettled([get(NABD_PAGES.bourse), get(NABD_PAGES.eggs), get(NABD_PAGES.chicks)]);
  if (b.status !== "fulfilled") return null;
  return buildReport(b.value, e.status === "fulfilled" ? e.value : null, c.status === "fulfilled" ? c.value : null);
}
