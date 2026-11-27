import { NextResponse } from "next/server";
import { analyzeWithGemini, analyzeWithGroq, analyzeWithClaude, type PhotoInput, type PhotoReport } from "@/lib/vision";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;
const LIMIT = Number(process.env.PHOTO_LIMIT_PER_HOUR || 10);
const hits = new Map<string, number[]>(); // حد بسيط لكل IP (بيتصفّر مع إعادة تشغيل السيرفر)

function limited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (arr.length >= LIMIT) return true;
  arr.push(now);
  hits.set(ip, arr);
  return false;
}

export async function POST(req: Request) {
  // كل خدمة ليها مفتاح بتتجرّب بالترتيب، ولو واحدة رفضت بنروح للي بعدها: Gemini ثم Groq (مجانيين) ثم Claude (مدفوع)
  const providers: [string, (i: PhotoInput) => Promise<PhotoReport>][] = [];
  if (process.env.GEMINI_API_KEY) providers.push(["gemini", analyzeWithGemini]);
  if (process.env.GROQ_API_KEY) providers.push(["groq", analyzeWithGroq]);
  if (process.env.ANTHROPIC_API_KEY) providers.push(["claude", analyzeWithClaude]);
  if (providers.length === 0) {
    return NextResponse.json({ error: "التشخيص بالصورة مش متفعّل لسه على السيرفر (مفيش مفتاح API)." }, { status: 503 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(ip)) {
    return NextResponse.json({ error: `وصلت للحد (${LIMIT} صور في الساعة). جرّب كمان شوية أو كلّم الدكتور على واتساب.` }, { status: 429 });
  }

  let body: { image?: string; mediaType?: string; age?: string; notes?: string; kind?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 }); }

  const mediaType = body.mediaType;
  if (!body.image || !mediaType || !["image/jpeg", "image/png", "image/webp"].includes(mediaType)) {
    return NextResponse.json({ error: "ابعت صورة JPG أو PNG." }, { status: 400 });
  }
  if (Buffer.byteLength(body.image, "base64") > MAX_BYTES) {
    return NextResponse.json({ error: "الصورة كبيرة قوي." }, { status: 413 });
  }

  const context = [
    body.kind ? `نوع الصورة: ${String(body.kind).slice(0, 40)}` : "",
    body.age ? `عمر الطيور: ${String(body.age).slice(0, 10)} يوم` : "",
    body.notes ? `ملاحظات المربي: ${String(body.notes).slice(0, 800)}` : "",
  ].filter(Boolean).join("\n");

  const input: PhotoInput = { image: body.image, mediaType, context };
  let busy = false;
  for (const [name, run] of providers) {
    try {
      const report = await run(input);
      return NextResponse.json({ report, provider: name });
    } catch (e) {
      console.error(`photo diagnose failed (${name})`, e);
      if (e instanceof Error && e.message === "quota") busy = true;
    }
  }
  return NextResponse.json(
    { error: busy ? "الخدمة عليها ضغط دلوقتي. جرّب كمان دقيقة، أو ابعت الصورة للدكتور على واتساب." : "حصلت مشكلة في التحليل. جرّب تاني بعد شوية." },
    { status: busy ? 429 : 502 },
  );
}
