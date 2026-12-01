// بورصة الدواجن من نبض المال (nabdmal.com): جدول أسعار منظّم بيتحدّث مرة في اليوم.
// بنقرا 3 صفحات بس (بورصة، بيض، كتاكيت) وبنحتفظ بالنتيجة 3 ساعات، وبنعرض المصدر برابطه.
// لو الصفحة اتغيّرت أو وقعت، الـ API بيرجع للطريقة القديمة (أخبار الجرايد).
import { sanitize, type PriceItem, type PriceKey, type PriceReport } from "./prices.ts";

export const NABD_NAME = "نبض المال";
export const NABD_BASE = "https://nabdmal.com/en/poultry-prices";
export const NABD_PAGES = { bourse: `${NABD_BASE}/bourse`, eggs: `${NABD_BASE}/eggs`, chicks: `${NABD_BASE}/chicks` } as const;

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

/** تاريخ البيانات (بتوقيت القاهرة) من أول وسم time في الصفحة */
export function dataDate(html: string): string | null {
  const iso = html.match(/<time[^>]*dateTime="([^"]+)"/)?.[1];
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
}

const find = (rows: string[][], name: RegExp) => rows.find((r) => name.test(r[0]));

/** بورصة: المعلن والمنفّذ. بنعرض المدى من المنفّذ للمعلن (63–64) */
export function parseBourse(html: string): PriceItem[] {
  const rows = tableRows(html);
  const out: PriceItem[] = [];
  const add = (key: PriceKey, name: RegExp) => {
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

async function get(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; AnbarBot/1.0; +https://anbar-mocha.vercel.app)", "Accept-Language": "en" },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.text();
}

/** null لو صفحة البورصة نفسها وقعت أو الأرقام مش موجودة (والباقي اختياري) */
export async function fetchNabd(): Promise<PriceReport | null> {
  const [b, e, c] = await Promise.allSettled([get(NABD_PAGES.bourse), get(NABD_PAGES.eggs), get(NABD_PAGES.chicks)]);
  if (b.status !== "fulfilled") return null;
  const date = dataDate(b.value);
  const items = [
    ...parseBourse(b.value),
    ...(e.status === "fulfilled" ? parseEggs(e.value) : []),
    ...(c.status === "fulfilled" ? parseChicks(c.value) : []),
  ];
  // نفس فلتر الأرقام المنطقية بتاع الطريقة القديمة
  const ok = date ? sanitize({ date, items }) : null;
  if (!ok || !ok.items.some((i) => i.key === "white_farm")) return null;
  const now = new Date().toISOString();
  return { date: ok.date, items: ok.items, source: { name: NABD_NAME, url: NABD_PAGES.bourse, title: "بورصة الدواجن اليوم", published: now }, fetchedAt: now };
}
