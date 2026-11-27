// طلب نصي بسيط بيرجع JSON، بيجرّب Groq ثم Gemini ثم Claude حسب المفاتيح الموجودة
import Anthropic from "@anthropic-ai/sdk";

function pickJson(text: string): unknown {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("no json");
  return JSON.parse(m[0]);
}

async function groq(system: string, user: string) {
  const base = process.env.GROQ_BASE_URL || "https://api.groq.com";
  const res = await fetch(`${base}/openai/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: process.env.GROQ_TEXT_MODEL || process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
      temperature: 0,
      max_completion_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }),
  });
  if (!res.ok) throw new Error(`groq ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return pickJson(j?.choices?.[0]?.message?.content ?? "");
}

async function gemini(system: string, user: string) {
  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const res = await fetch(`${base}/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0 },
    }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return pickJson(j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "");
}

async function claude(system: string, user: string) {
  const msg = await new Anthropic().messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 1200,
    system,
    messages: [{ role: "user", content: user }],
  });
  const b = msg.content.find((x) => x.type === "text");
  return pickJson(b && b.type === "text" ? b.text : "");
}

export async function askJson(system: string, user: string): Promise<unknown> {
  const order: [string, (s: string, u: string) => Promise<unknown>][] = [];
  if (process.env.GROQ_API_KEY) order.push(["groq", groq]);
  if (process.env.GEMINI_API_KEY) order.push(["gemini", gemini]);
  if (process.env.ANTHROPIC_API_KEY) order.push(["claude", claude]);
  if (!order.length) throw new Error("no ai key");
  let last: unknown;
  for (const [name, fn] of order) {
    try { return await fn(system, user); } catch (e) { last = e; console.warn(`askJson ${name} failed`, e); }
  }
  throw last;
}
