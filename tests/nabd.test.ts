import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBourse, parseEggs, parseChicks, parseFeed, dataDate, buildReport, buildFeedReport, NABD_FEED_PAGE } from "../lib/nabd.ts";

const row = (n: string, ...v: string[]) => `<tr><th scope="row"><span><img src="x.svg"/>${n}</span></th>${v.map((x) => `<td><bdi class="num">${x}</bdi></td>`).join("")}</tr>`;
// زي الصفحة الحقيقية: "Data date:" وبعدها وسم time
const stamp = (iso: string, text: string) => `<span>Data date<!-- -->:</span><time dateTime="${iso}" class="num">${text}</time>`;
const page = (rows: string, iso = "2026-12-01T16:00:56.000Z", text = "December 1, 2026") =>
  `<table><tbody>${rows}</tbody></table><p>${stamp(iso, text)}</p>`;

test("bourse rows parse to traded-announced range", () => {
  const items = parseBourse(page(row("White broiler chicken", "64", "63") + row("Sasso chicken", "81", "80") + row("Baladi (native) chicken", "101", "100") + row("Spent breeder hens", "59", "58")));
  assert.deepEqual(items.map((i) => [i.key, i.min, i.max]), [["white_farm", 63, 64], ["sasso_farm", 80, 81], ["baladi_farm", 100, 101], ["mothers_farm", 58, 59]]);
});

test("eggs and chicks", () => {
  assert.deepEqual(parseEggs(page(row("White eggs", "108", "110"))), [{ key: "egg_carton", min: 108, max: 110 }]);
  const c = parseChicks(page(row("Broiler chick – company hatcheries", "17–22") + row("Sasso chick", "17–18")));
  assert.deepEqual(c, [{ key: "chick_white", min: 17, max: 22 }, { key: "chick_sasso", min: 17, max: 18 }]);
});

test("changed page gives nothing, not garbage", () => {
  assert.deepEqual(parseBourse("<html>moved</html>"), []);
  assert.equal(dataDate("<html></html>"), null);
  assert.equal(dataDate(page(""))!.date, "2026-12-01");
});

test("dataDate reads the exchange section date, not the first time tag on the page", () => {
  // ساعة الذهب فوق في الصفحة بتاريخ النهارده، وقسم البورصة تحت بتاريخ امبارح
  const html = `<time dateTime="2026-12-02T04:13:02.000Z" data-live-time="datetime">الأربعاء، 2 ديسمبر 2026 · 6:13 ص</time>`
    + page(row("White broiler chicken", "64", "63"), "2026-12-01T16:00:56.000Z", "December 1, 2026");
  assert.equal(dataDate(html)!.date, "2026-12-01");
});

test("dataDate accepts the Arabic label too", () => {
  const html = `<span>تاريخ البيانات<!-- -->:</span><time dateTime="2026-12-02T00:00:53.000Z" class="num">2 ديسمبر 2026</time>`;
  assert.equal(dataDate(html)!.date, "2026-12-02");
});

test("buildReport: each group gets its own page date, stale pages are dropped", () => {
  const now = new Date("2026-12-02T10:00:00+02:00"); // 2 ديسمبر الصبح
  const bourse = page(row("White broiler chicken", "64", "63") + row("Sasso chicken", "81", "80"), "2026-12-02T00:00:53.000Z", "December 2, 2026");
  const eggs = page(row("White eggs", "108", "110"), "2026-11-28T09:00:00.000Z", "November 28, 2026"); // أقدم من 3 أيام
  const chicks = page(row("Broiler chick – company hatcheries", "19–24"), "2026-12-01T09:00:00.000Z", "December 1, 2026");
  const r = buildReport(bourse, eggs, chicks, now)!;
  assert.equal(r.date, "2026-12-02");
  const byKey = Object.fromEntries(r.items.map((i) => [i.key, i]));
  assert.equal(byKey.white_farm.date, "2026-12-02");
  assert.equal(byKey.chick_white.date, "2026-12-01"); // الكتاكيت بتاريخ صفحتها مش بتاريخ البورصة
  assert.equal(byKey.egg_carton, undefined); // صفحة البيض قديمة: صفوفها اتشالت
});

test("buildReport: source.published is the source's own stamp, not fetch time", () => {
  const now = new Date("2026-12-02T10:00:00+02:00");
  const bourse = page(row("White broiler chicken", "64", "63"), "2026-12-02T00:00:53.000Z", "December 2, 2026");
  const r = buildReport(bourse, null, null, now)!;
  assert.equal(r.source.published, "2026-12-02T00:00:53.000Z");
  assert.equal(r.fetchedAt, now.toISOString());
});

test("buildReport: stale bourse page returns null so the API falls back", () => {
  const now = new Date("2026-12-05T10:00:00+02:00");
  const bourse = page(row("White broiler chicken", "64", "63"), "2026-12-01T09:00:00.000Z", "December 1, 2026"); // عمره 4 أيام
  assert.equal(buildReport(bourse, null, null, now), null);
});

test("buildReport: feed-age rows never masquerade as today's", () => {
  // أسعار بتاريخ 24 نوفمبر والنهارده 2 ديسمبر: ممنوع تطلع كتقرير "النهارده"
  const now = new Date("2026-12-02T10:00:00+02:00");
  const bourse = page(row("White broiler chicken", "64", "63"), "2026-11-24T09:00:00.000Z", "November 24, 2026"); // عمره 8 أيام
  assert.equal(buildReport(bourse, null, null, now), null);
});

// صفحة أعلاف الشركات: نفس شكل الجدول، والخانة فيها السعر وبعده نسبة البروتين
const feedRow = (n: string, s: string, g: string, f: string) =>
  `<tr><th scope="row">${n}</th><td><bdi class="num">${s}</bdi></td><td><bdi class="num">${g}</bdi></td><td><bdi class="num">${f}</bdi></td></tr>`;
const feedPage = (rows: string, iso = "2026-12-09T04:01:05.000Z") =>
  `<table><thead><tr><th>الشركة</th><th>بادي</th><th>نامي</th><th>ناهي</th></tr></thead><tbody>${rows}</tbody></table><p>${stamp(iso, "9 ديسمبر 2026")}</p>`;
const threeMills = feedRow("نيو هوب", "25,950 23.5%", "25,500 21.5%", "25,500 19.5%")
  + feedRow("الإيمان", "22,750 23%", "22,650 21%", "22,500 19%")
  + feedRow("الدقهلية", "25,900 23%", "25,500 21%", "25,400 19%");

test("feed table: the protein percent is not read as part of the price", () => {
  assert.deepEqual(parseFeed(feedPage(feedRow("نيو هوب", "25,950 23.5%", "25,500 21.5%", "25,500 19.5%"))), [
    { company: "نيو هوب", starter: 25950, grower: 25500, finisher: 25500 },
  ]);
});

test("feed report: page date, Arabic mill names, source link", () => {
  const now = new Date("2026-12-09T10:00:00+02:00");
  const r = buildFeedReport(feedPage(threeMills), now)!;
  assert.equal(r.date, "2026-12-09");
  assert.equal(r.source.url, NABD_FEED_PAGE);
  assert.deepEqual(r.companies.map((c) => [c.company, c.starter]), [["نيو هوب", 25950], ["الإيمان", 22750], ["الدقهلية", 25900]]);
});

test("feed report: stale page, short table and broken page give nothing", () => {
  const now = new Date("2026-12-09T10:00:00+02:00");
  assert.equal(buildFeedReport(feedPage(threeMills, "2026-12-04T04:01:00.000Z"), now), null); // أقدم من 3 أيام
  assert.equal(buildFeedReport(feedPage(feedRow("نيو هوب", "25,950 23.5%", "25,500 21.5%", "25,500 19.5%")), now), null); // أقل من 3 شركات
  assert.equal(buildFeedReport("<html>moved</html>", now), null);
});
