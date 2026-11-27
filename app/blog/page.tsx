import type { Metadata } from "next";
import { BlogList } from "@/components/blog/BlogList";

export const metadata: Metadata = {
  title: "من البحث للعنبر | عنبر",
  description: "ملخصات أبحاث الدواجن بالعربي البسيط: البحث قال إيه، وتعمل إيه في عنبرك.",
};

export default function BlogPage() {
  return <BlogList />;
}
