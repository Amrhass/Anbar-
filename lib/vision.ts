import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM, PROMPT_TAIL, normalize, type PhotoReport } from "./vision-prompt";
export type { PhotoReport };

export interface PhotoInput {
  image: string; // base64
  mediaType: string;
  context: string;
}

// ---------- Google Gemini (فيه free tier) ----------

const GEMINI_SCHEMA = {
  type: "OBJECT",
  properties: {
    image_ok: { type: "BOOLEAN" },
    image_issue: { type: "STRING" },
    observations: { type: "ARRAY", items: { type: "STRING" } },
    possibilities: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          likelihood: { type: "STRING", enum: ["high", "medium", "low"] },
          why: { type: "STRING" },
        },
        required: ["name", "likelihood", "why"],
      },
    },
    urgent: { type: "BOOLEAN" },
    notifiable_suspected: { type: "BOOLEAN" },
    actions: { type: "ARRAY", items: { type: "STRING" } },
    ask_vet: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["image_ok", "observations", "possibilities", "urgent", "notifiable_suspected", "actions", "ask_vet"],
};

// لو موديل مش متاح أو وصل لحد الاستخدام المجاني، بنجرّب اللي بعده
function geminiModels(): string[] {
  const list = [process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"]
    .filter((m): m is string => !!m);
  return [...new Set(list)];
}

export async function analyzeWithGemini(input: PhotoInput): Promise<PhotoReport> {
  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{
      role: "user",
      parts: [
        { inline_data: { mime_type: input.mediaType, data: input.image } },
        { text: (input.context || "مفيش معلومات إضافية.") + PROMPT_TAIL },
      ],
    }],
    generationConfig: { responseMimeType: "application/json", responseSchema: GEMINI_SCHEMA, temperature: 0.2, maxOutputTokens: 4096 },
  });

  let quotaHit = false;
  for (const model of geminiModels()) {
    const res = await fetch(`${base}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body,
    });
    if (res.status === 404 || res.status === 429 || res.status === 503) {
      if (res.status !== 404) quotaHit = true;
      console.warn(`gemini ${model}: ${res.status}, trying next`);
      continue;
    }
    if (res.status === 403) throw new Error(`gemini 403 (المشروع مش متاح له الخطة المجانية أو المفتاح مش مسموح): ${(await res.text()).slice(0, 200)}`);
    if (!res.ok) throw new Error(`gemini ${model} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = await res.json();
    const text: string | undefined = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
    if (!text) throw new Error(`gemini ${model}: empty response (${j?.candidates?.[0]?.finishReason ?? j?.promptFeedback?.blockReason ?? "?"})`);
    return normalize(JSON.parse(text));
  }
  throw new Error(quotaHit ? "quota" : "no gemini model available");
}

// ---------- Groq (فيه free tier من غير كارت) ----------

export async function analyzeWithGroq(input: PhotoInput): Promise<PhotoReport> {
  const base = process.env.GROQ_BASE_URL || "https://api.groq.com";
  const res = await fetch(`${base}/openai/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
      temperature: 0.2,
      max_completion_tokens: 2048,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM + JSON_SHAPE },
        {
          role: "user",
          content: [
            { type: "text", text: (input.context || "مفيش معلومات إضافية.") + PROMPT_TAIL },
            { type: "image_url", image_url: { url: `data:${input.mediaType};base64,${input.image}` } },
          ],
        },
      ],
    }),
  });
  if (res.status === 429) throw new Error("quota");
  if (!res.ok) throw new Error(`groq ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  const text: string = j?.choices?.[0]?.message?.content ?? "";
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("groq: no json in response");
  return normalize(JSON.parse(m[0]));
}

const JSON_SHAPE = `

رد بـ JSON بس، بالشكل ده بالظبط:
{"image_ok":true,"image_issue":"","observations":["..."],"possibilities":[{"name":"...","likelihood":"high|medium|low","why":"..."}],"urgent":false,"notifiable_suspected":false,"actions":["..."],"ask_vet":["..."]}`;

// ---------- Anthropic Claude (مدفوع، اختياري) ----------

export async function analyzeWithClaude(input: PhotoInput): Promise<PhotoReport> {
  const client = new Anthropic();
  const msg = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 1500,
    system: SYSTEM,
    tools: [{ name: "report", description: "تقرير التشخيص المبدئي من الصورة", input_schema: toJsonSchema(GEMINI_SCHEMA) as Anthropic.Tool.InputSchema }],
    tool_choice: { type: "tool", name: "report" },
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: input.mediaType as "image/jpeg", data: input.image } },
        { type: "text", text: (input.context || "مفيش معلومات إضافية.") + PROMPT_TAIL },
      ],
    }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("no report");
  return normalize(block.input);
}

function toJsonSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(toJsonSchema);
  if (s && typeof s === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(s)) out[k] = k === "type" && typeof v === "string" ? v.toLowerCase() : toJsonSchema(v);
    return out;
  }
  return s;
}

