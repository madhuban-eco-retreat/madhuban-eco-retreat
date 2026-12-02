import { buildMetadata } from "@/lib/seo";
import { formatInr, lowestRegularRate } from "@/lib/pricing/rate-card.mjs";
import SEO from "@/components/seo/Seo";
import ResortsNearBhopalPage, { SCHEMAS } from "@/components/resortsNearBhopal/ResortsNearBhopalPage";

export const dynamic = "force-static";

export const metadata = buildMetadata({
  title: "Resort Near Bhopal | Jungle Stay in Ratapani from " + formatInr(lowestRegularRate()),
  description: `Jungle resort near Bhopal, 1 hour away in Ratapani Tiger Reserve. Safari tents, pool villa, mud houses and glamping from ${formatInr(
    lowestRegularRate(),
  )}/night with meals.`,
  path: "/resorts-near-bhopal",
  ogImage:
    "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/banner/desktop/madhuban-eco-retreat-home-page-banner-aerial-view.jpg",
  ogImageAlt: "Aerial view of Madhuban Eco Retreat, a jungle resort near Bhopal",
});

export default function Page() {
  return (
    <>
      <SEO schemas={SCHEMAS} />
      <ResortsNearBhopalPage />
    </>
  );
}
