import { NextResponse } from "next/server";
import { admin, once, sendToFarm } from "@/lib/alerts-server";
import { roundDay, type Round } from "@/lib/broiler";

// Vercel بيشغّلها كل يوم (vercel.json). بتفكّر اللي ما سجلش النهارده، وبتنبه للتحصين بتاع بكرة.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const db = admin();
  if (!db) return NextResponse.json({ ok: false, reason: "not configured" });

  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  const stamp = now.toISOString().slice(0, 10);
  const { data: rows } = await db.from("rounds").select("id, farm_id, data");
  const byFarm = new Map<string, string[]>();
  for (const row of rows ?? []) {
    const r = row.data as Round;
    if (r.endedOn) continue;
    const day = roundDay(r.startDate, now);
    if (day < 1 || day > r.marketDay + 3) continue;
    const lines: string[] = [];
    if (!r.logs.some((l) => l.day === day)) lines.push(`${r.name}: لسه ما اتسجلش نافق النهارده (يوم ${day}).`);
    for (const v of r.vaccines) if (v.day === day + 1) lines.push(`${r.name}: بكرة تحصين ${v.name}. جهّز اللقاح.`);
    if (lines.length) byFarm.set(row.farm_id, [...(byFarm.get(row.farm_id) ?? []), ...lines]);
  }
  let farms = 0;
  for (const [farmId, lines] of byFarm) {
    if (!(await once(db, `daily:${farmId}:${stamp}`, farmId))) continue;
    await sendToFarm(db, farmId, { title: "عنبر: تفكير بالليل", body: lines.join("\n"), url: "/round?quick=1", tag: `daily-${stamp}` });
    farms++;
  }
  return NextResponse.json({ ok: true, farms });
}
