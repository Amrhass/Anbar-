import { NextResponse } from "next/server";
import { askJson } from "@/lib/ai-text";
import { fetchNabd, fetchNabdFeed } from "@/lib/nabd";
import {
  COMPANY_PROMPT, EXTRACT_PROMPT, articleText, daysOld, parseNewsRss, sanitize, sanitizeCompanies,
  type CompanyReport, type PriceKind, type PriceReport,
} from "@/lib/prices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UA = "Mozilla/5.0 (compatible; AnbarBot/1.0; +https://anbar-mocha.vercel.app)";

type Parsed = { date: string } & Record<string, unknown>;

const SEARCH: Record<PriceKind, { queries: string[]; prompt: string; maxAge: number; parse: (raw: unknown) => Parsed | null }> = {
  poultry: {
    queries: ["أسعار الدواجن اليوم بورصة", "بورصة الدواجن اليوم سعر الفراخ البيضاء"],
    prompt: EXTRACT_PROMPT, maxAge: 3, parse: (r) => sanitize(r, "poultry"),
  },
  // أخبار أسعار الشركات مش بتنزل كل يوم، فبنقبل خبر لحد 3 أيام (ولو مفيش، الجدول المنظّم بتاع نبض المال هو الأساس)
  companies: {
    queries: ["أسعار الأعلاف اليوم في الشركات بادي نامي ناهي", "أسعار الأعلاف اليوم تباين البادي والنامي والناهي"],
    prompt: COMPANY_PROMPT, maxAge: 3, parse: sanitizeCompanies,
  },
};

// آخر أسعار سليمة في ذاكرة السيرفر، لو المصدر وقع
const lastGood: Partial<Record<PriceKind, unknown>> = {};

async function getText(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ar" }, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.text();
}

async function find(kind: PriceKind) {
  const base = process.env.NEWS_RSS_BASE || "https://www.bing.com";
  const { queries, prompt, maxAge, parse } = SEARCH[kind];
  const seen = new Set<string>();
  for (const q of queries) {
    let candidates;
    try {
      candidates = parseNewsRss(await getText(`${base}/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=ar&mkt=ar-eg`), kind);
    } catch (e) {
      console.warn(`${kind} rss failed`, e);
      continue;
    }
    for (const c of candidates.filter((c) => !seen.has(c.url)).slice(0, 4)) {
      seen.add(c.url);
      try {
        const text = articleText(await getText(c.url));
        if (text.length < 80) continue;
        const parsed = parse(await askJson(prompt, `عنوان الخبر: ${c.title}\nتاريخ النشر: ${c.published.toISOString()}\n\n${text}`));
        if (!parsed || daysOld(parsed.date) > maxAge || daysOld(parsed.date) < -1) continue;
        return { ...parsed, source: { name: c.source, url: c.url, title: c.title, published: c.published.toISOString() }, fetchedAt: new Date().toISOString() };
      } catch (e) {
        console.warn(`${kind} article failed`, c.url, e);
      }
    }
  }
  return null;
}

export async function GET() {
  const kinds: PriceKind[] = ["poultry", "companies"];
  // الأسعار الأساسية من جدول البورصة المنظّم، ولو وقع أو قديم نرجع لأخبار الجرايد
  const poultry = async () => {
    try {
      const n = await fetchNabd();
      if (n && daysOld(n.date) <= 3 && daysOld(n.date) >= -1) return n;
    } catch (e) { console.warn("nabd failed", e); }
    return find("poultry");
  };
  // الأعلاف: جدول نبض المال المنظّم الأول، ولو وقع أو قديم نرجع لأخبار الجرايد
  const companies = async () => {
    try {
      const n = await fetchNabdFeed();
      if (n && daysOld(n.date) <= 3 && daysOld(n.date) >= -1) return n;
    } catch (e) { console.warn("nabd feed failed", e); }
    return find("companies");
  };
  const found = await Promise.all(kinds.map((k) => (k === "poultry" ? poultry() : companies()).catch((e) => { console.error(`${k} failed`, e); return null; })));
  kinds.forEach((k, i) => { if (found[i]) lastGood[k] = found[i]; });
  // آخر نسخة في الذاكرة ما تفضلش تتعرض للأبد لو المصدر وقع: أقدم من 3 أيام بنرميها
  const recent = (r: unknown) => (r && daysOld((r as { date: string }).date) <= 3 ? r : null);
  const report = (found[0] ?? recent(lastGood.poultry) ?? null) as PriceReport | null;
  const companiesReport = (found[1] ?? recent(lastGood.companies) ?? null) as CompanyReport | null;
  if (!report && !companiesReport) {
    return NextResponse.json({ error: "الأسعار مش متاحة دلوقتي." }, { status: 503, headers: { "Cache-Control": "public, s-maxage=300" } });
  }
  const fresh = found.every(Boolean);
  return NextResponse.json(
    { report, companies: companiesReport },
    { headers: { "Cache-Control": fresh ? "public, s-maxage=10800, stale-while-revalidate=86400" : "public, s-maxage=900" } },
  );
}
