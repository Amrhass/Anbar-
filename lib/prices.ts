// أسعار الدواجن اليومية: بنلاقي أحدث خبر "بورصة الدواجن" من الجرايد المصرية، والذكاء الاصطناعي يطلّع الأرقام منه.
// مفيش حد بيحدّثها بإيده. لو الخبر قديم أو الأرقام مش منطقية، مش بنعرضها.

export type PriceKey =
  | "white_farm" | "white_market" | "sasso_farm" | "sasso_market" | "baladi_market" | "baladi_farm"
  | "mothers_farm" | "chick_white" | "chick_sasso" | "egg_carton";

export type PriceKind = "poultry" | "companies";

export interface PriceItem { key: PriceKey; min: number; max: number; date?: string /* تاريخ السعر عند المصدر YYYY-MM-DD (لو مختلف عن تاريخ التقرير) */ }

export interface PriceReport {
  date: string; // التاريخ المكتوب في الخبر YYYY-MM-DD
  items: PriceItem[];
  source: { name: string; url: string; title: string; published: string };
  fetchedAt: string;
}

export const PRICE_LABELS: Record<PriceKey, { label: string; unit: string; group: "farm" | "market" | "chicks" | "eggs" }> = {
  white_farm: { label: "الفراخ البيضاء", unit: "جنيه/كجم", group: "farm" },
  sasso_farm: { label: "الساسو", unit: "جنيه/كجم", group: "farm" },
  baladi_farm: { label: "البلدي", unit: "جنيه/كجم", group: "farm" },
  mothers_farm: { label: "الأمهات", unit: "جنيه/كجم", group: "farm" },
  chick_white: { label: "كتكوت أبيض", unit: "جنيه", group: "chicks" },
  chick_sasso: { label: "كتكوت ساسو", unit: "جنيه", group: "chicks" },
  white_market: { label: "البيضاء للمستهلك", unit: "جنيه/كجم", group: "market" },
  sasso_market: { label: "الساسو للمستهلك", unit: "جنيه/كجم", group: "market" },
  baladi_market: { label: "البلدي للمستهلك", unit: "جنيه/كجم", group: "market" },
  egg_carton: { label: "كرتونة البيض (30)", unit: "جنيه", group: "eggs" },
};

const KIND_KEYS: Record<PriceKind, PriceKey[]> = {
  poultry: ["white_farm", "white_market", "sasso_farm", "sasso_market", "baladi_market", "baladi_farm", "mothers_farm", "chick_white", "chick_sasso", "egg_carton"],
  companies: [],
};

// حدود منطقية (جنيه). أي رقم برّاها غالباً اتقرا غلط
const SANE: Record<PriceKey, [number, number]> = {
  white_farm: [25, 200], white_market: [30, 250], sasso_farm: [30, 250], sasso_market: [35, 300],
  baladi_market: [40, 350], baladi_farm: [40, 350], mothers_farm: [20, 200], chick_white: [2, 80], chick_sasso: [2, 80], egg_carton: [40, 400],
};

const SOURCES: Record<string, string> = {
  "almasryalyoum.com": "المصري اليوم",
  "dostor.org": "الدستور",
  "elwatannews.com": "الوطن",
  "albawabhnews.com": "البوابة نيوز",
  "youm7.com": "اليوم السابع",
  "gate.ahram.org.eg": "بوابة الأهرام",
  "cairo24.com": "القاهرة 24",
  "masrawy.com": "مصراوي",
  "almalnews.com": "المال",
  "elbalad.news": "صدى البلد",
  "shorouknews.com": "الشروق",
  "alamalmal.net": "عالم المال",
};

const TITLE_RE: Record<PriceKind, RegExp> = {
  poultry: /(دواجن|الفراخ|فراخ)/,
  companies: /(أعلاف|الأعلاف|علف|العلف)/,
};

export interface Candidate { title: string; url: string; published: Date; source: string }

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

/** من RSS بتاع Bing News: الأخبار اللي من جرايد معروفة، الأحدث الأول */
export function parseNewsRss(xml: string, kind: PriceKind = "poultry"): Candidate[] {
  const out: Candidate[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = decode(m[1].match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
    let link = decode(m[1].match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "");
    const pub = new Date(decode(m[1].match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? ""));
    try {
      const u = new URL(link);
      const real = u.searchParams.get("url");
      if (real) link = real;
      const host = new URL(link).hostname.replace(/^www\./, "");
      const source = Object.keys(SOURCES).find((d) => host === d || host.endsWith("." + d));
      if (!source || isNaN(pub.getTime())) continue;
      if (!TITLE_RE[kind].test(title)) continue;
      if (/(أسبوع|خلال أسبوع|شهر)/.test(title)) continue; // ملخصات مش أسعار يوم
      out.push({ title, url: link, published: pub, source: SOURCES[source] });
    } catch {}
  }
  return out.sort((a, b) => b.published.getTime() - a.published.getTime());
}

/** نص الخبر من غير HTML، والفقرات اللي فيها أرقام بس */
export function articleText(html: string): string {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(nav|header|footer|aside)[\s\S]*?<\/\1>/gi, " ");
  const text = decode(body.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|h\d|li|div)>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ");
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 15 && /\d/.test(l) && /(جني|كيلو|كتكوت|كرتونة|الساسو|البيضاء|البلدي|طن|علف|ذرة|صويا|ردة)/.test(l));
  return [...new Set(lines)].join("\n").slice(0, 6000);
}

export const EXTRACT_PROMPT = `أنت بتقرا خبر مصري عن أسعار الدواجن. طلّع الأسعار المكتوبة في النص بالظبط، من غير أي تخمين.
- لو السعر رقم واحد، min = max = الرقم. لو مدى (من 17 لـ 18)، min و max.
- "بالمزرعة" أو "البورصة" = farm. "للمستهلك" أو "الأسواق" أو "المحلات" = market.
- لو حاجة مش مكتوبة، ما تحطهاش خالص.
- date = تاريخ اليوم اللي الأسعار بتاعته حسب الخبر، بصيغة YYYY-MM-DD.
رد بـ JSON بس بالشكل ده:
{"date":"2026-11-27","items":[{"key":"white_farm","min":65,"max":66}]}
المفاتيح المسموحة: white_farm, white_market, sasso_farm, sasso_market, baladi_market, mothers_farm, chick_white, chick_sasso, egg_carton`;

/** بنشيل أي رقم مش منطقي أو مفتاح غريب */
export function sanitize(raw: unknown, kind: PriceKind = "poultry"): { date: string; items: PriceItem[] } | null {
  const r = (raw ?? {}) as { date?: unknown; items?: unknown };
  const date = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "";
  if (!date || !Array.isArray(r.items)) return null;
  const seen = new Set<string>();
  const items: PriceItem[] = [];
  for (const it of r.items as Record<string, unknown>[]) {
    const key = it?.key as PriceKey;
    if (!KIND_KEYS[kind].includes(key) || seen.has(key)) continue;
    let min = Number(it.min), max = Number(it.max ?? it.min);
    if (!isFinite(min) || !isFinite(max)) continue;
    if (min > max) [min, max] = [max, min];
    const [lo, hi] = SANE[key];
    if (min < lo || max > hi || max - min > max * 0.5) continue;
    seen.add(key);
    const item: PriceItem = { key, min, max };
    if (typeof it.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(it.date)) item.date = it.date;
    items.push(item);
  }
  const must: PriceKey[] = ["white_farm", "white_market"];
  if (!items.some((i) => must.includes(i.key))) return null;
  return { date, items };
}

/** أيام بين تاريخين (بتوقيت القاهرة) */
export function daysOld(date: string, now = new Date()): number {
  const cairo = new Date(now.toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  const [y, m, d] = date.split("-").map(Number);
  const a = Date.UTC(y, m - 1, d);
  const b = Date.UTC(cairo.getFullYear(), cairo.getMonth(), cairo.getDate());
  return Math.round((b - a) / 86400000);
}

// ---------- أسعار العلف حسب الشركة ----------

export interface CompanyFeed { company: string; starter?: number; grower?: number; finisher?: number }

export interface CompanyReport {
  date: string;
  companies: CompanyFeed[];
  source: { name: string; url: string; title: string; published: string };
  fetchedAt: string;
}

export const COMPANY_PROMPT = `أنت بتقرا خبر مصري فيه أسعار علف الدواجن لكل شركة (بادي ونامي وناهي) بالجنيه للطن.
- طلّع كل شركة مكتوب سعرها، باسمها زي ما هو مكتوب.
- starter = بادي، grower = نامي، finisher = ناهي. الأرقام من غير فواصل (25,950 تبقى 25950).
- لو شركة ناقصها سعر، سيبه.
- ما تخترعش شركات أو أرقام مش مكتوبة.
- date = تاريخ الأسعار حسب الخبر بصيغة YYYY-MM-DD.
رد بـ JSON بس بالشكل ده:
{"date":"2026-11-22","companies":[{"company":"الوادي","starter":24500,"grower":24100,"finisher":24050}]}`;

export function sanitizeCompanies(raw: unknown): { date: string; companies: CompanyFeed[] } | null {
  const r = (raw ?? {}) as { date?: unknown; companies?: unknown };
  const date = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "";
  if (!date || !Array.isArray(r.companies)) return null;
  const ok = (x: unknown) => {
    const n = Number(typeof x === "string" ? x.replace(/[,٬\s]/g, "") : x);
    return isFinite(n) && n >= 8000 && n <= 60000 ? n : undefined;
  };
  const seen = new Set<string>();
  const companies: CompanyFeed[] = [];
  for (const c of r.companies as Record<string, unknown>[]) {
    const name = typeof c?.company === "string" ? c.company.trim().replace(/^شركة\s+/, "") : "";
    if (!name || name.length > 30 || /\d/.test(name) || seen.has(name)) continue;
    const row: CompanyFeed = { company: name, starter: ok(c.starter), grower: ok(c.grower), finisher: ok(c.finisher) };
    if (row.starter == null && row.grower == null && row.finisher == null) continue;
    seen.add(name);
    companies.push(row);
  }
  if (companies.length < 3) return null;
  return { date, companies };
}
