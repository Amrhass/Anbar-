import { test } from "node:test";
import assert from "node:assert/strict";
import { diagnose } from "../lib/diseases.ts";
import { roundDay, computeStats, alertsFor, targetWeightG, DEFAULT_VACCINES, type Round } from "../lib/broiler.ts";

const top = (day: number, symptoms: string[], mortality: any) => diagnose({ day, symptoms, mortality })[0]?.disease.id;

test("classic presentations rank first", () => {
  assert.equal(top(28, ["white_diarrhea", "vent_pecking", "lethargy", "pm_bursa", "pm_muscle_hem"], "sudden_high"), "ibd");
  assert.equal(top(30, ["green_diarrhea", "neck_twist", "rales", "pm_proventriculus"], "sudden_high"), "nd");
  assert.equal(top(25, ["bloody_diarrhea", "wet_litter", "pm_ceca_blood"], "moderate"), "cocci");
  assert.equal(top(32, ["cyanosis", "face_swelling", "shank_hem", "lethargy"], "sudden_high"), "ai");
  assert.equal(top(35, ["rales", "poor_growth", "pm_fibrin", "pm_airsac"], "moderate"), "crd");
  assert.equal(top(38, ["panting", "low_feed"], "sudden_high"), "heat");
  assert.equal(top(35, ["belly_swollen", "gasping", "pm_fluid"], "moderate"), "ascites");
  assert.equal(top(4, ["lethargy", "belly_swollen", "low_feed"], "moderate"), "omph");
  assert.equal(top(26, ["dark_diarrhea", "pm_intestine_ballooned"], "sudden_high"), "ne");
  assert.equal(top(20, ["rales", "nasal", "pm_kidney", "wet_litter"], "moderate"), "ib");
});

test("no symptoms gives no result", () => {
  assert.equal(diagnose({ day: 10, symptoms: [], mortality: "low" }).length, 0);
});

test("round day and stats", () => {
  assert.equal(roundDay("2026-11-01", new Date(2026, 10, 1)), 1);
  assert.equal(roundDay("2026-11-01", new Date(2026, 10, 10)), 10);
  const r: Round = { id: "x", name: "t", startDate: "2026-11-01", chicks: 1000, breed: "ross", marketDay: 35, vaccines: DEFAULT_VACCINES, doneVaccines: [], doneTasks: {}, logs: [
    { day: 9, deaths: 1, feedKg: 60, waterL: 120 },
    { day: 10, deaths: 5, feedKg: 50, waterL: 90, avgWeightG: 250 },
  ]};
  const s = computeStats(r);
  assert.equal(s.alive, 994);
  assert.ok(Math.abs(s.mortalityPct - 0.6) < 1e-9);
  const a = alertsFor(r, 10);
  assert.ok(a.some(x => x.level === "warn" && x.text.includes("0.50")) || a.some(x => x.text.includes("0.50")));
  assert.ok(a.some(x => x.text.includes("المياه")));
  assert.ok(a.some(x => x.text.includes("الوزن")));
  assert.ok(targetWeightG(7) === 190);
});

import { BREEDS } from "../lib/breeds.ts";
import { PROGRAMS, programVaccines } from "../lib/programs.ts";
import { feedPhase, tasksForDay } from "../lib/broiler.ts";

test("slow breeds reach ~2 kg near their market day", () => {
  for (const b of BREEDS.filter((x) => x.id === "sasso" || x.id === "tanta1")) {
    const w = targetWeightG(b.marketDay, b.id);
    assert.ok(w > 1900 && w < 2300, `${b.id} ${w}`);
  }
  assert.ok(targetWeightG(35, "ross") > 2000);
});

test("programs are well formed and every breed points to one", () => {
  const ids = new Set(PROGRAMS.map((p) => p.id));
  for (const b of BREEDS) assert.ok(ids.has(b.program), b.id);
  for (const p of PROGRAMS) {
    const v = programVaccines(p.id);
    assert.equal(new Set(v.map((x) => x.id)).size, v.length);
    const max = p.kind === "layer" ? 600 : 40;
    assert.ok(v.every((x) => x.day >= 1 && x.day <= max && x.name), p.id);
  }
});

test("feed change task appears once per switch", () => {
  const days = Array.from({ length: 60 }, (_, i) => i + 1);
  const switches = days.filter((d) => tasksForDay(d, [], "sasso").some((t) => t.id.startsWith("feed-")));
  assert.equal(switches.length, 2);
  assert.equal(feedPhase(16, "sasso").name, "بادي");
  assert.equal(feedPhase(16, "ross").name, "نامي");
});

import { vetsFor, GOVS, type Vet } from "../lib/vets.ts";

test("vets match by governorate, and the farmer's area comes first", () => {
  const mk = (id: string, coverage: Vet["coverage"]): Vet => ({ id, name: id, phone: "201000000000", coverage, specialty: "", years: 1, fieldVisits: false, hours: "" });
  const list = [
    mk("far", [{ gov: "الشرقية", areas: ["فاقوس"] }]),
    mk("near", [{ gov: "الشرقية", areas: ["بلبيس", "الزقازيق"] }]),
    mk("whole", [{ gov: "الشرقية", areas: [] }]),
    mk("other", [{ gov: "الدقهلية", areas: [] }]),
  ];
  const r = vetsFor("الشرقية", "مركز بلبيس", list);
  assert.deepEqual(r.map((m) => m.vet.id), ["near", "whole", "far"]);
  assert.deepEqual(r.map((m) => m.nearby), [true, true, false]);
  assert.equal(vetsFor("", "بلبيس", list).length, 0);
  assert.equal(vetsFor("الشرقية", "ب", list).find((m) => m.vet.id === "far")!.nearby, false);
  assert.equal(GOVS.length, 27);
});

import { vaccinesIcs } from "../lib/ics.ts";

test("vaccine calendar has one event per vaccine on the right date", () => {
  const r: Round = { id: "r1", name: "دورة, تجربة", startDate: "2026-11-30", chicks: 100, breed: "ross", marketDay: 35, vaccines: DEFAULT_VACCINES, doneVaccines: [], doneTasks: {}, logs: [] };
  const ics = vaccinesIcs(r, new Date(Date.UTC(2026, 10, 27)));
  assert.equal(ics.match(/BEGIN:VEVENT/g)!.length, DEFAULT_VACCINES.length);
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20261130")); // يوم 1
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20261206")); // يوم 7
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20261218")); // يوم 19 بيعدّي آخر الشهر صح
  assert.ok(ics.includes("دورة\\, تجربة"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
});

import { parseNewsRss, articleText, sanitize, daysOld } from "../lib/prices.ts";

const RSS = `<?xml version="1.0"?><rss><channel>
<item><title>هدوء يسبق ذروة الشتاء.. رحلة أسعار الدواجن في الأسواق خلال أسبوع</title><link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3a%2f%2fwww.youm7.com%2fstory%2f1&amp;mkt=ar-eg</link><pubDate>Fri, 27 Nov 2026 03:39:00 GMT</pubDate></item>
<item><title>بورصة الدواجن بعد الارتفاع.. سعر الفراخ البيضاء اليوم الجمعة 27 نوفمبر 2026</title><link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3a%2f%2fwww.almasryalyoum.com%2fnews%2fdetails%2f4421852&amp;mkt=ar-eg</link><pubDate>Fri, 27 Nov 2026 02:17:00 GMT</pubDate></item>
<item><title>أسعار الدواجن اليوم الخميس 26 نوفمبر 2026</title><link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3a%2f%2fwww.dostor.org%2f5791475&amp;mkt=ar-eg</link><pubDate>Wed, 25 Nov 2026 18:00:00 GMT</pubDate></item>
<item><title>أسعار الدواجن اليوم</title><link>http://www.bing.com/news/apiclick.aspx?url=https%3a%2f%2funknown-site.com%2fx</link><pubDate>Fri, 27 Nov 2026 05:00:00 GMT</pubDate></item>
</channel></rss>`;

test("news rss: known sources only, newest first, no weekly summaries", () => {
  const c = parseNewsRss(RSS);
  assert.deepEqual(c.map((x) => x.source), ["المصري اليوم", "الدستور"]);
  assert.equal(c[0].url, "https://www.almasryalyoum.com/news/details/4421852");
});

test("article text keeps price lines only", () => {
  const html = `<html><script>var x=1</script><nav>القائمة 123</nav><p>سجل سعر كيلو الفراخ البيضاء في المزرعة نحو 66 جنيهًا اليوم</p><p>اقرأ أيضا</p><p>الكتكوت الأبيض من 17 إلى 18 جنيها</p></html>`;
  const t = articleText(html);
  assert.ok(t.includes("66 جنيهًا") && t.includes("الكتكوت الأبيض"));
  assert.ok(!t.includes("var x") && !t.includes("القائمة"));
});

test("sanitize drops impossible numbers and unknown keys", () => {
  const s = sanitize({ date: "2026-11-27", items: [
    { key: "white_farm", min: 66, max: 65 }, { key: "chick_white", min: 1700, max: 1800 },
    { key: "hacker", min: 1, max: 2 }, { key: "sasso_farm", min: 95 }, { key: "white_farm", min: 10, max: 10 },
  ] })!;
  assert.deepEqual(s.items, [{ key: "white_farm", min: 65, max: 66 }, { key: "sasso_farm", min: 95, max: 95 }]);
  assert.equal(sanitize({ date: "2026-11-27", items: [{ key: "sasso_farm", min: 95 }] }), null);
  assert.equal(sanitize({ date: "27/11", items: [] }), null);
});

test("days old uses Cairo date", () => {
  assert.equal(daysOld("2026-11-27", new Date(Date.UTC(2026, 10, 27, 10))), 0);
  assert.equal(daysOld("2026-11-26", new Date(Date.UTC(2026, 10, 27, 23))), 2); // بعد نص الليل في القاهرة
});


import { sanitizeCompanies } from "../lib/prices.ts";

test("company feed prices: real names, ton prices, at least 3 companies", () => {
  const ok = sanitizeCompanies({ date: "2026-11-22", companies: [
    { company: "الوادي", starter: 24500, grower: 24100, finisher: 24050 },
    { company: "شركة الإيمان", starter: "22,750", grower: 22650, finisher: 22500 },
    { company: "نيو هوب", starter: 25950, grower: 255, finisher: 25500 },
    { company: "الوادي", starter: 1 },
    { company: "123", starter: 24000 },
  ] })!;
  assert.deepEqual(ok.companies.map((c) => c.company), ["الوادي", "الإيمان", "نيو هوب"]);
  assert.equal(ok.companies[1].starter, 22750);
  assert.equal(ok.companies[2].grower, undefined);
  assert.equal(sanitizeCompanies({ date: "2026-11-22", companies: [{ company: "أ", starter: 24000 }] }), null);
});

import { fcr, epef, mortality, profit, feedNeeded } from "../lib/calc.ts";

test("calculators", () => {
  // 1000 طائر، وزن 2042 جم، علف 3200 كجم → اتكسب 2000 كجم → تحويل 1.6
  assert.equal(fcr(3200, 1000, 2042), 1.6);
  assert.equal(fcr(0, 1000, 2000), null);
  assert.ok(Math.abs(epef(95, 2.2, 35, 1.6)! - 373.2) < 0.1);
  assert.deepEqual(mortality(5000, 150), { pct: 3, alive: 4850, livability: 97 });
  const p = profit({ chicks: 1000, chickPrice: 17, feedKg: 3500, feedPricePerTon: 24000, otherCosts: 10000, birdsSold: 960, avgWeightKg: 2.2, pricePerKg: 63 });
  assert.equal(p.cost, 17000 + 84000 + 10000);
  assert.ok(Math.abs(p.revenue - 960 * 2.2 * 63) < 1e-6);
  assert.ok(Math.abs(p.breakEvenPrice - 111000 / (960 * 2.2)) < 1e-9);
  const f = feedNeeded(1000, 1, 35, "ross");
  assert.ok(f.kg > 2800 && f.kg < 4000, String(f.kg)); // حوالي 3.3 طن لكل ألف طائر في 35 يوم
  assert.equal(f.bags50, Math.ceil(f.kg / 50));
});

import { forecastDay, moneySummary, feedStock, medStatus } from "../lib/round-extra.ts";
test("round extras: forecast, money, stock, meds", () => {
  const r: any = {
    id: "x", name: "t", startDate: "2026-11-01", chicks: 1000, breed: "cobb", marketDay: 35,
    vaccines: [], doneVaccines: [], doneTasks: {},
    logs: [{ day: 1, deaths: 10, feedKg: 20 }, { day: 21, deaths: 2, feedKg: 100, avgWeightG: 900 }],
    money: [{ id: "a", date: "2026-11-01", kind: "expense", cat: "chicks", amount: 25000 }, { id: "b", date: "2026-12-05", kind: "income", cat: "sale", amount: 100000 }],
    feedIn: [{ id: "f", date: "2026-11-01", kg: 1000, pricePerTon: 30000 }],
    meds: [{ id: "m", startDay: 30, days: 3, name: "x", withdrawalDays: 7 }],
  };
  const f = forecastDay(r, 2000)!;
  assert.ok(f.day > 21 && f.day < 60);
  const m = moneySummary(r);
  assert.equal(m.expenses, 25000 + 30000);
  assert.equal(m.net, 100000 - 55000);
  const st = feedStock(r);
  assert.equal(st.left, 880);
  const ms = medStatus(r, 31, 35);
  assert.equal(ms.active.length, 1);
  assert.equal(ms.conflicts[0].clearDay, 39);
});

import { validateLog } from "../lib/validate.ts";
import { buildPlan } from "../lib/plan.ts";
test("validate: impossible blocked, odd confirmed, bag fix", () => {
  const r: any = { id: "x", name: "t", startDate: "2026-11-01", chicks: 1000, breed: "cobb", marketDay: 35, vaccines: [], doneVaccines: [], doneTasks: {}, logs: [{ day: 9, deaths: 2, avgWeightG: 250 }] };
  assert.equal(validateLog(r, 10, { deaths: 5000 })[0].level, "block");
  assert.equal(validateLog(r, 10, { deaths: 2.5 })[0].level, "block");
  assert.equal(validateLog(r, 10, { feedKg: 0 })[0].level, "confirm");
  const bags = validateLog(r, 10, { feedKg: 1 });
  assert.equal(bags[0].fix?.value, 50);
  assert.equal(validateLog(r, 10, { avgWeightG: 0.3 })[0].fix?.value, 300);
  assert.equal(validateLog(r, 10, { avgWeightG: 200 })[0].level, "confirm"); // أقل من آخر وزنة
  assert.equal(validateLog(r, 10, { deaths: 2, feedKg: 30 }).length, 0);
});
test("plan: vaccine, heat, missing log, ordering", () => {
  const start = new Date(2026, 10, 1);
  const now = new Date(2026, 10, 25); // يوم 25
  const r: any = { id: "x", name: "t", startDate: "2026-11-01", chicks: 1000, breed: "cobb", marketDay: 35, doneVaccines: [], doneTasks: {},
    vaccines: [{ id: "v", day: 25, name: "نيوكاسل", method: "مياه شرب" }], logs: [{ day: 20, deaths: 1 }] };
  void start;
  const p = buildPlan(r, { now, weather: { tMax: 35, tMin: 20, humidity: 40 } });
  const ids = p.map((x) => x.id);
  assert.ok(ids.includes("vax-v"));
  assert.ok(ids.includes("heat"));
  assert.ok(ids.includes("log-missing"));
  assert.equal(p[0].level, "urgent");
  assert.ok(p.findIndex((x) => x.level === "tip") === -1 || p.findIndex((x) => x.level === "tip") > p.findIndex((x) => x.level === "urgent"));
});

import { parseWeather, GOV_COORDS } from "../lib/weather.ts";
test("weather: every governorate has coordinates and parsing works", () => {
  for (const g of GOVS) assert.ok(GOV_COORDS[g], g);
  const w = parseWeather({ current: { relative_humidity_2m: 70 }, daily: { temperature_2m_max: [25.4, 24.7], temperature_2m_min: [13.2, 14.6] } }, "الشرقية")!;
  assert.deepEqual([w.tMax, w.tMin, w.tMaxTomorrow, w.humidity], [25, 13, 25, 70]);
  assert.equal(parseWeather({}, "x"), null);
});

import { egPhone, whatsappRequest } from "../lib/alerts-server.ts";
test("alerts: egyptian phones and whatsapp payload", () => {
  assert.equal(egPhone("010-1234-5678"), "201012345678");
  assert.equal(egPhone("+20 115 976 5503"), "201159765503");
  assert.equal(egPhone("0020 1012345678"), "201012345678");
  assert.equal(egPhone("12345"), null);
  const { url, init } = whatsappRequest("201012345678", "سطر\nسطر", { WHATSAPP_PHONE_ID: "99", WHATSAPP_TOKEN: "t" } as any);
  assert.equal(url, "https://graph.facebook.com/v22.0/99/messages");
  const b = JSON.parse(init.body);
  assert.equal(b.template.name, "anbar_alert");
  assert.equal(b.template.components[0].parameters[0].text, "سطر · سطر");
});

test("barn temperature: plan alert and validation", () => {
  const now = new Date(2026, 10, 13); // يوم 13
  const r: any = { id: "x", name: "t", startDate: "2026-11-01", chicks: 1000, breed: "cobb", marketDay: 35, doneVaccines: [], doneTasks: {}, vaccines: [],
    logs: [{ day: 12, deaths: 1 }, { day: 13, deaths: 1, tempC: 34 }] };
  const p = buildPlan(r, { now });
  const hot = p.find((x) => x.id === "barn-hot-13")!;
  assert.ok(hot && hot.title.includes("34") && hot.level === "urgent");
  assert.equal(validateLog(r, 13, { tempC: 60 })[0].level, "block");
  assert.equal(validateLog(r, 13, { tempC: 28 }).length, 0);
});

import { layerStd, layerLightHours, weekOf } from "../lib/layers.ts";
test("layer standards from Hy-Line Brown", () => {
  assert.equal(weekOf(1), 1); assert.equal(weekOf(7), 1); assert.equal(weekOf(8), 2);
  const r = layerStd(70); // أسبوع 10
  assert.equal(r.phase, "rear"); assert.equal(r.bodyG, 896);
  const p = layerStd(26 * 7);
  assert.equal(p.phase, "lay"); assert.ok(p.henDay > 95 && p.henDay < 97);
  assert.ok(layerStd(80 * 7).henDay < p.henDay);
  assert.equal(layerLightHours(1), 22); assert.equal(layerLightHours(10 * 7), 12); assert.equal(layerLightHours(30 * 7), 16);
});

import { eggSummary, ageLabel, lighting } from "../lib/broiler.ts";
test("layer round: tasks, egg drop alert, hen-day", () => {
  const r: any = { id: "l", name: "بياض", startDate: "2026-01-01", chicks: 1000, breed: "hyline-brown", marketDay: 560, doneVaccines: [], doneTasks: {}, vaccines: [],
    logs: [{ day: 209, deaths: 0, eggs: 950 }, { day: 210, deaths: 0, eggs: 820, feedKg: 112 }] };
  const a = alertsFor(r, 210);
  assert.ok(a.some((x) => x.level === "danger" && x.text.includes("البيض قلّ")));
  const e = eggSummary(r, 210);
  assert.equal(Math.round(e.henDay!), 82);
  assert.ok(e.std! > 90);
  assert.equal(ageLabel(210, "hyline-brown"), "أسبوع 30");
  assert.equal(ageLabel(10, "cobb"), "يوم 10");
  assert.ok(tasksForDay(210, [], "hyline-brown").some((t) => t.id === "egg-collect"));
  assert.ok(lighting(70, "hyline-brown").includes("12"));
  assert.equal(feedPhase(210, "hyline-brown").name, "بياض 1");
});

test("eggs validation: trays hint and impossible counts", () => {
  const r: any = { id: "l", name: "b", startDate: "2026-01-01", chicks: 1000, breed: "hyline-brown", marketDay: 560, doneVaccines: [], doneTasks: {}, vaccines: [], logs: [] };
  assert.equal(validateLog(r, 200, { eggs: 31 })[0].fix?.value, 930);
  assert.equal(validateLog(r, 200, { eggs: 2000 })[0].level, "confirm");
  assert.equal(validateLog(r, 200, { eggs: 940 }).length, 0);
});

import { parseBody, parseInline, slugify, validSlug } from "../lib/posts.ts";
test("posts: markdown-lite, inline, slugs", () => {
  const b = parseBody("## الفكرة\nسطر أول\nسطر تاني\n\n- نقطة 1\n- نقطة 2\n1. أولاً\n> مهم\nفقرة");
  assert.deepEqual(b.map((x) => x.t), ["h2", "p", "ul", "ol", "quote", "p"]);
  assert.equal((b[1] as any).text, "سطر أول سطر تاني");
  const i = parseInline("شوف **ده** و[البحث](https://doi.org/10.1/x) و[وحش](javascript:alert(1))");
  assert.deepEqual(i.map((x) => x.t), ["text", "b", "text", "a", "text"]);
  assert.ok(!JSON.stringify(i).includes('"href":"javascript'));
  assert.equal(slugify("Timing of IBD vaccination in broilers: a field study!"), "timing-of-ibd-vaccination-in-broilers-a-field");
  assert.equal(slugify("توقيت الجمبورو"), "");
  assert.ok(validSlug("post-202611-ab12c")); assert.ok(!validSlug("Bad Slug"));
});

import { methodOf, stepsFor, vaccineStepsForDay } from "../lib/support.ts";
test("support steps around vaccines", () => {
  assert.equal(methodOf({ name: "جمبورو", method: "مياه شرب" }), "water");
  assert.equal(methodOf({ name: "ماريك", method: "حقن تحت الجلد في المفرخ" }), "hatchery");
  assert.equal(methodOf({ name: "H5", method: "حقن تحت جلد الرقبة" }), "injection");
  const w = stepsFor({ name: "جمبورو (حي)", method: "مياه شرب" });
  assert.ok(w.some((s) => s.offset === -1 && s.text.includes("الكلور")));
  assert.ok(w.some((s) => s.text.includes("لبن مجفف")));
  const inj = stepsFor({ name: "نيوكاسل + H5 (ميت)", method: "حقن تحت الجلد" });
  assert.ok(!inj.some((s) => s.text.includes("الكلور")));
  const r: any = { vaccines: [{ id: "v", day: 13, name: "جمبورو", method: "مياه شرب" }], doneVaccines: [], logs: [] };
  assert.ok(vaccineStepsForDay(r, 12).length >= 2);
  assert.ok(vaccineStepsForDay(r, 13).length >= 3);
});
