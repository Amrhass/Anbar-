// المقالات: ملخصات أبحاث بيكتبها فريق عنبر
export interface Post {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  takeaways: string[];
  tags: string[];
  source_title?: string | null;
  source_journal?: string | null;
  source_year?: number | null;
  source_url?: string | null;
  status: "draft" | "published";
  published_at?: string | null;
  updated_at?: string;
}

export const TAGS = ["تسمين", "بياض", "أمراض", "تحصين", "تغذية", "إدارة العنبر", "اقتصاد"];

/** رابط المقال: حروف إنجليزي وأرقام وشرطة بس */
export function slugify(s: string): string {
  const out = s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, " ").replace(/_/g, " ").trim().split(/\s+/).filter(Boolean).slice(0, 8).join("-");
  return out.replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}
export function randomSlug(now = new Date()): string {
  return `post-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${Math.random().toString(36).slice(2, 7)}`;
}
export const validSlug = (s: string) => /^[a-z0-9-]{3,80}$/.test(s);

export type Block =
  | { t: "h2" | "h3" | "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "quote"; text: string };

/** تنسيق بسيط: ## عنوان، ### عنوان صغير، - نقطة، 1. رقم، > اقتباس، وسطر فاضي بين الفقرات */
export function parseBody(src: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { t: "ul" | "ol"; items: string[] } | null = null;
  const flush = () => {
    if (para.length) blocks.push({ t: "p", text: para.join(" ") });
    para = [];
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of src.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^###\s+(.*)/))) { flush(); blocks.push({ t: "h3", text: m[1] }); }
    else if ((m = line.match(/^##?\s+(.*)/))) { flush(); blocks.push({ t: "h2", text: m[1] }); }
    else if ((m = line.match(/^>\s?(.*)/))) { flush(); blocks.push({ t: "quote", text: m[1] }); }
    else if ((m = line.match(/^[-*•]\s+(.*)/))) {
      if (para.length) { blocks.push({ t: "p", text: para.join(" ") }); para = []; }
      if (!list || list.t !== "ul") { if (list) blocks.push(list); list = { t: "ul", items: [] }; }
      list.items.push(m[1]);
    } else if ((m = line.match(/^[0-9٠-٩]+[.)]\s+(.*)/))) {
      if (para.length) { blocks.push({ t: "p", text: para.join(" ") }); para = []; }
      if (!list || list.t !== "ol") { if (list) blocks.push(list); list = { t: "ol", items: [] }; }
      list.items.push(m[1]);
    } else {
      if (list) { blocks.push(list); list = null; }
      para.push(line);
    }
  }
  flush();
  return blocks;
}

export type Inline = { t: "text" | "b"; text: string } | { t: "a"; text: string; href: string };
/** **تقيل** و [نص](https://رابط) بس، والباقي نص عادي */
export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ t: "text", text: s.slice(last, m.index) });
    if (m[1] != null) out.push({ t: "b", text: m[1] });
    else out.push({ t: "a", text: m[2], href: m[3] });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ t: "text", text: s.slice(last) });
  return out;
}

export const readMinutes = (p: Pick<Post, "body" | "summary">) => Math.max(1, Math.round(((p.body + " " + p.summary).split(/\s+/).length) / 180));
