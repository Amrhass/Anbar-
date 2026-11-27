import { NextResponse } from "next/server";
import { admin, once, sendToFarm } from "@/lib/alerts-server";
import { alertsFor, type Round } from "@/lib/broiler";

// العميل بيقول "اتسجل يوم كذا في دورة كذا". السيرفر بيقرا الدورة بنفسه ويقرر فيه تنبيه ولا لأ،
// عشان محدش يقدر يبعت رسايل بكلام من عنده.
export async function POST(req: Request) {
  const db = admin();
  if (!db) return NextResponse.json({ ok: false, reason: "not configured" });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const { data: u } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!u?.user) return NextResponse.json({ ok: false }, { status: 401 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const roundId = String(body?.roundId ?? ""), day = Number(body?.day);
  if (!roundId || !Number.isInteger(day)) return NextResponse.json({ ok: false }, { status: 400 });

  const { data: row } = await db.from("rounds").select("farm_id, data").eq("id", roundId).single();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  const { data: mem } = await db.from("members").select("user_id").eq("farm_id", row.farm_id).eq("user_id", u.user.id).maybeSingle();
  if (!mem) return NextResponse.json({ ok: false }, { status: 403 });

  const r = row.data as Round;
  const danger = alertsFor(r, day).filter((a) => a.level === "danger");
  if (!danger.length) return NextResponse.json({ ok: true, sent: false });
  if (!(await once(db, `alert:${roundId}:${day}`, row.farm_id))) return NextResponse.json({ ok: true, sent: false, reason: "already" });

  const { data: farm } = await db.from("farms").select("name").eq("id", row.farm_id).single();
  const res = await sendToFarm(db, row.farm_id, {
    title: `⚠ ${farm?.name ?? "عنبر"}: ${r.name} يوم ${day}`,
    body: danger.map((a) => a.text).join("\n"),
    url: `/diagnose?day=${day}`,
    tag: `alert-${roundId}-${day}`,
  });
  return NextResponse.json({ ok: true, sent: true, ...res });
}
