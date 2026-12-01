import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBourse, parseEggs, parseChicks, dataDate } from "../lib/nabd.ts";

const row = (n: string, ...v: string[]) => `<tr><th scope="row"><span><img src="x.svg"/>${n}</span></th>${v.map((x) => `<td><bdi class="num">${x}</bdi></td>`).join("")}</tr>`;
const page = (rows: string) => `<time dateTime="2026-12-01T16:00:56.000Z">December 1, 2026</time><table><tbody>${rows}</tbody></table>`;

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
  assert.equal(dataDate(page("")), "2026-12-01");
});
