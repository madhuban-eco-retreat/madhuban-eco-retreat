import { getPublishedBlogSlugs } from "@/lib/blog/queries";

// lastmod is the day the page itself last changed. Update it when you edit a
// page; never use the build date, or crawlers learn to ignore it.
const sitemapUrls = [
  { url: "/", priority: 1.0, lastmod: "2026-12-02" },

  { url: "/about-us", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/stay-in-ratapani-tiger-reserve", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/experiences", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/ratapani-tiger-safari", priority: 0.9, lastmod: "2026-12-02" },
  { url: "/experiences/ratapani-jungle-safari", priority: 0.9, lastmod: "2026-12-23" },
  { url: "/experiences/ratapani-hike-experience", priority: 0.9, lastmod: "2026-12-23" },
  { url: "/dining", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/nearby-attractions", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/gallery", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/contact-us", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/booking", priority: 0.8, lastmod: "2026-12-23" },
  { url: "/day-outing", priority: 0.9, lastmod: "2026-12-23" },
  { url: "/resorts-near-bhopal", priority: 0.9, lastmod: "2026-12-02" },

  { url: "/experiences/forest-walks-and-nature-trails", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/experiences/bird-watching-and-wilderness", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/experiences/recreational-facilities", priority: 0.8, lastmod: "2026-12-02" },

  { url: "/blogs", priority: 0.8, lastmod: "2026-12-02" },
  { url: "/stay-in-ratapani-tiger-reserve/safari-tent", priority: 0.64, lastmod: "2026-12-23" },
  { url: "/stay-in-ratapani-tiger-reserve/mud-house-standard", priority: 0.64, lastmod: "2026-12-23" },
  { url: "/stay-in-ratapani-tiger-reserve/pool-side-villa", priority: 0.64, lastmod: "2026-12-23" },
  { url: "/stay-in-ratapani-tiger-reserve/glamping-tents", priority: 0.64, lastmod: "2026-12-23" },
  { url: "/stay-in-ratapani-tiger-reserve/camping-tent", priority: 0.64, lastmod: "2026-12-23" },
];

const BASE_URL = "https://www.madhubanecoretreat.com";

// Used only when a post has no date of its own.
const FALLBACK_LASTMOD = new Date("2026-12-02");

// Refreshed hourly so a newly published post becomes discoverable without
// waiting for the next deploy.
export const revalidate = 3600;

export default async function sitemap() {
  let blogEntries = [];
  try {
    // Sourced from Supabase. This previously called the MongoDB backend, which
    // no longer receives new posts — anything written in the admin panel would
    // have been missing from the sitemap entirely.
    const posts = await getPublishedBlogSlugs();
    blogEntries = posts.map((post) => ({
      url: `${BASE_URL}/blogs/${post.slug}`,
      lastModified: new Date(post.updated_at ?? post.published_at ?? FALLBACK_LASTMOD),
      changeFrequency: "weekly",
      priority: 0.64,
    }));
  } catch (error) {
    // A sitemap missing its posts beats a 500 that costs every static URL too.
    console.error("[sitemap] could not load blog posts:", error);
  }

  return [
    ...sitemapUrls.map((item) => ({
      url: `${BASE_URL}${item.url}`,
      lastModified: new Date(item.lastmod),
      priority: item.priority,
      changeFrequency: "weekly",
    })),
    ...blogEntries,
    // Category and author archives are noindex (thin pages), so they stay out
    // of the sitemap — it lists indexable canonical URLs only.
  ];
}
