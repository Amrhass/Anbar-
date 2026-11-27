import { NextResponse } from "next/server";
import { weatherUrl, parseWeather } from "@/lib/weather";

export async function GET(req: Request) {
  const gov = new URL(req.url).searchParams.get("gov") ?? "";
  const url = weatherUrl(gov);
  if (!url) return NextResponse.json({ weather: null }, { status: 400 });
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const w = r.ok ? parseWeather(await r.json(), gov) : null;
    return NextResponse.json({ weather: w }, { headers: { "Cache-Control": w ? "public, s-maxage=3600, stale-while-revalidate=7200" : "no-store" } });
  } catch {
    return NextResponse.json({ weather: null });
  }
}
