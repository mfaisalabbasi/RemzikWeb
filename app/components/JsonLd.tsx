const CANONICAL_ORIGIN = "https://www.remzic.com";
const ORG_ID = `${CANONICAL_ORIGIN}/#organization`;
const WEBSITE_ID = `${CANONICAL_ORIGIN}/#website`;

const ORGANIZATION_DESCRIPTION =
  "Remzic is a global real-world asset investment and tokenization platform that connects assets, financial institutions, and investors, following Islamic finance principles.";

interface OrganizationJsonLdProps {
  /** Only pass verified, publicly official profile URLs. */
  sameAs?: string[];
}

export function OrganizationAndWebsiteJsonLd({
  sameAs = [],
}: OrganizationJsonLdProps) {
  const verifiedSameAs = sameAs.filter(
    (url) => typeof url === "string" && url.startsWith("https://"),
  );

  const organizationNode: Record<string, unknown> = {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Remzic",
    url: `${CANONICAL_ORIGIN}/`,
    description: ORGANIZATION_DESCRIPTION,
    logo: {
      "@type": "ImageObject",
      url: `${CANONICAL_ORIGIN}/icon.svg`,
    },
  };

  if (verifiedSameAs.length > 0) {
    organizationNode.sameAs = verifiedSameAs;
  }

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode,
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "Remzic",
        url: `${CANONICAL_ORIGIN}/`,
        inLanguage: "en",
        publisher: {
          "@id": ORG_ID,
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export { ORG_ID, WEBSITE_ID, CANONICAL_ORIGIN };
