import { PortableText } from "@portabletext/react";
import { portableTextComponents } from "@/app/_components/PortableTextComponents";
import { client } from "@/lib/sanity/client";
import { NEWS_ITEM_QUERY } from "@/lib/sanity/queries";
import type { News } from "@/lib/sanity/types";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/app/_components/Crumbs";
import { JsonLd } from "@/app/_components/JsonLd";
import { SafeLink } from "@/app/_components/SafeLink";
import { articleNode, breadcrumbList, graph } from "@/lib/jsonld";
import { safePortableHref } from "@/lib/safe-href";

const options = { next: { revalidate: 30 } };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const newsItem = await client.fetch<News | null>(NEWS_ITEM_QUERY, { slug }, options);
  if (!newsItem) {
    return {
      title: 'News item not found',
      robots: { index: false, follow: false },
    };
  }
  return {
    title: newsItem.title,
    description: newsItem.excerpt,
    alternates: { canonical: `/news/${slug}` },
    openGraph: {
      title: newsItem.title,
      description: newsItem.excerpt,
      type: 'article',
      url: `/news/${slug}`,
      publishedTime: newsItem.publishedAt,
    },
    twitter: {
      card: 'summary_large_image',
      title: newsItem.title,
      description: newsItem.excerpt,
    },
  };
}

export default async function NewsItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const newsItem = await client.fetch<News | null>(NEWS_ITEM_QUERY, resolvedParams, options);
  
  if (!newsItem) notFound();

  const safeSourceUrl = safePortableHref(newsItem.sourceUrl);
  const path = `/news/${newsItem.slug.current}`;
  const articleJsonLd = graph(
    articleNode({
      headline: newsItem.title,
      description: newsItem.excerpt ?? newsItem.title,
      path,
      datePublished: newsItem.publishedAt,
      citations: safeSourceUrl
        ? [{ '@type': 'CreativeWork', name: newsItem.sourceName ?? newsItem.title, url: safeSourceUrl }]
        : undefined,
    }),
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Newsroom', path: '/newsroom' },
      { name: newsItem.title, path },
    ]),
  );

  return (
    <main className="container mx-auto min-h-screen max-w-4xl pt-32 pb-16 px-8">
      <JsonLd data={articleJsonLd} />
      <Crumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/newsroom", label: "Newsroom" },
          { label: newsItem.title },
        ]}
      />
      <Link
        href="/newsroom"
        className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        ← Newsroom
      </Link>

      <article className="prose prose-invert prose-lg max-w-none">
        <header className="mb-12">
          <div className="flex items-center gap-4 mb-6">
            {newsItem.isAiGenerated && (
              <span className="bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded border border-emerald-500/20">
                AI Curated
              </span>
            )}
            <p className="text-muted-foreground text-lg">
              Escherbridge
              {" · "}
              <time dateTime={newsItem.publishedAt}>
                {new Date(newsItem.publishedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  timeZone: 'UTC',
                })}
              </time>
            </p>
          </div>
          <h1 className="text-5xl font-bold mb-6 leading-tight text-glow">{newsItem.title}</h1>
          
          {newsItem.sourceName && (
            <div className="text-muted-foreground italic">
              Original source:{' '}
              <SafeLink
                href={safeSourceUrl}
                className="text-emerald-400 underline decoration-emerald-400/40 underline-offset-4 hover:text-emerald-300 hover:decoration-emerald-300 transition-colors"
              >
                {newsItem.sourceName}
              </SafeLink>
            </div>
          )}
        </header>

        <div className="max-w-none">
          {Array.isArray(newsItem.body) && (
            <PortableText 
              value={newsItem.body} 
              components={portableTextComponents}
            />
          )}
        </div>

        <footer className="mt-16 pt-8 border-t border-white/10">
          <p className="text-sm text-muted-foreground leading-relaxed">
            This post was automatically curated and summarized by the PrimusNeo Intelligence Engine from a verified technology news source. Our goal is to provide high-signal updates on the future of federated infrastructure.
          </p>
        </footer>
      </article>
    </main>
  );
}
