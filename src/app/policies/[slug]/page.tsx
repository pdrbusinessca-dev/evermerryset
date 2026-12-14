import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { policies } from "@/components/content/policies";
import { PolicyLayout } from "@/components/content/policy-layout";


export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;
  const p = policies[slug];
  return p ? { title: p.title, description: p.description, ...pageSeo(`/policies/${slug}`, p.title, p.description) } : {};
}

export default async function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  const page = policies[(await params).slug];
  if (!page) notFound();
  return <PolicyLayout title={page.title}>{page.body}</PolicyLayout>;
}
