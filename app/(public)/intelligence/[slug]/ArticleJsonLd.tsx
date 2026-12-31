import Script from "next/script";
import { CANONICAL_ORIGIN, ORG_ID, WEBSITE_ID } from "@/app/components/JsonLd";

interface ArticleJsonLdProps {
  slug: string;
  headline: string;
  description?: string;
  datePublished: string;
  dateModified?: string;
  authorName?: string;
  imageUrl?: string;
}

export function ArticleJsonLd({
  slug,
  headline,
  description,
  datePublished,
  dateModified,
  authorName,
  imageUrl,
}: ArticleJsonLdProps) {
  const canonicalUrl = `${CANONICAL_ORIGIN}/intelligence/${slug}`;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${canonicalUrl}#article`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
      isPartOf: { "@id": WEBSITE_ID },
    },
    headline,
    url: canonicalUrl,
    datePublished,
    publisher: {
      "@id": ORG_ID,
    },
  };

  if (description) {
    schema.description = description;
  }
  if (dateModified) {
    schema.dateModified = dateModified;
  }
  if (authorName) {
    schema.author = {
      "@type": "Organization",
      name: authorName,
    };
  }
  if (imageUrl) {
    schema.image = imageUrl.startsWith("http")
      ? imageUrl
      : `${CANONICAL_ORIGIN}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
  }

  return (
    <Script
      id={`remzic-article-jsonld-${slug}`}
      type="application/ld+json"
      strategy="afterInteractive"
    >
      {JSON.stringify(schema)}
    </Script>
  );
}
