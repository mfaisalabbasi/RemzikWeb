import type { MetadataRoute } from "next";

const CANONICAL_ORIGIN = "https://www.remzic.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const publicRoutes = [
    "",
    "/compliance",
    "/privacy",
    "/terms",
    "/intelligence",
    "/intelligence/about",
    "/intelligence/insights",
    "/intelligence/interviews",
    "/intelligence/newsletter",
    "/intelligence/research",
    "/intelligence/videos",
  ];

  return publicRoutes.map((route) => ({
    url: `${CANONICAL_ORIGIN}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "daily",
    priority: route === "" ? 1 : 0.7,
  }));
}
