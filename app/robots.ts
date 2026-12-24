import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://remzic.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/investor",
          "/partner",
          "/invitations",
          "/auth",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
