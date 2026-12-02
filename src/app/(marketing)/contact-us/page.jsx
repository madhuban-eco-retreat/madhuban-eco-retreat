export const dynamic = "force-static";

import { buildMetadata } from "@/lib/seo";
import ContactPage2 from "@/components/contact/Contact2";
import SEO from "@/components/seo/Seo";
import { ORG_REF } from "@/lib/schema/organization";
const schema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: "Contact Madhuban Eco Retreat",
  url: "https://www.madhubanecoretreat.com/contact-us",
  description:
    "Get in touch with Madhuban Eco Retreat, an eco-friendly jungle resort near Ratapani Wildlife Sanctuary, Madhya Pradesh.",
  mainEntity: ORG_REF,
};

export default function ContactPage() {
  return (
    <>
      <SEO schemas={[schema]} />
      <ContactPage2 />
    </>
  );
}

export const metadata = buildMetadata({
  title: "Contact Madhuban Eco Retreat | Jungle Retreat in Ratapani",
  description:
    "Contact with Madhuban Eco Retreat, a top eco tourism and detox jungle retreat in Ratapani. Get a response within 24 hrs for any bookings & inquiries.",
  path: "/contact-us",
  keywords: [
    "Contact Madhuban Eco Retreat",
    "Eco tourism",
    "Nature resort near Ratapani",
    "Detox retreat",
    "Resorts near Bhopal for day outing",
    "Contact jungle resort near Bhopal",
    "Eco resort Bhopal",
    "Eco resort India",
  ],
});
