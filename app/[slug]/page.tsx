import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CmsPageRenderer } from "@/components/cms/CmsPageRenderer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CmsPageContent } from "@/lib/cms/pages";

type Props = { params: Promise<{ slug: string }> };

async function getPublishedPage(slug: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("site_pages")
    .select("id,title,published_content,status")
    .eq("id", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !data?.published_content) return null;
  return data as { id: string; title: string; published_content: CmsPageContent };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  return page ? { title: `${page.title} | MY DDAY EVENT` } : {};
}

export default async function DynamicPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page) notFound();
  return <CmsPageRenderer content={page.published_content} />;
}
