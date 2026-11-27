import type { Metadata } from "next";
import { PostView } from "@/components/blog/PostView";

// العنوان والوصف للمشاركة على واتساب وفيسبوك وجوجل
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !/^[a-z0-9-]{3,80}$/.test(slug)) return { title: "مقال | عنبر" };
  try {
    const r = await fetch(`${url}/rest/v1/posts?slug=eq.${slug}&status=eq.published&select=title,summary`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 300 },
    });
    const [p] = r.ok ? await r.json() : [];
    if (!p) return { title: "مقال | عنبر" };
    return { title: `${p.title} | عنبر`, description: p.summary, openGraph: { title: p.title, description: p.summary, type: "article", locale: "ar_EG" } };
  } catch {
    return { title: "مقال | عنبر" };
  }
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PostView slug={slug} />;
}
