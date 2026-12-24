import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://remzic.com";
  const now = new Date();

  const publicRoutes = [
    "",
    "/intelligence",
    "/intelligence/about",
    "/intelligence/insights",
    "/intelligence/interviews",
    "/intelligence/newsletter",
    "/intelligence/research",
    "/intelligence/videos",
  ];

  return publicRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "daily",
    priority: route === "" ? 1 : 0.7,
  }));
}
