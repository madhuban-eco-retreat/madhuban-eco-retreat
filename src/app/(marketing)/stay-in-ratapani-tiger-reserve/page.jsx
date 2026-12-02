export const dynamic = "force-static";
import { buildMetadata } from "@/lib/seo";
import { lowestRegularRate, formatInr } from "@/lib/pricing/rate-card.mjs";
import SEO from "@/components/seo/Seo";
import Stay from "@/components/stay/Stay";
import { withOrg } from "@/lib/schema/organization";

const staySchema = {
  "@context": "https://schema.org",
  "@type": "Resort",
  name: "Madhuban Eco Retreat",
  url: "https://www.madhubanecoretreat.com/stay-in-ratapani-tiger-reserve",
  description:
    "Eco-friendly resort stay near Bhopal offering safari tents, mud houses, poolside villas, glamping tents, and jungle camping near Ratapani.",
  image: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/stay/safari-tent/stay-at-safari-tent-madhuban-eco-retreat.avif",
  telephone: "+91 9770 558 419",
  email: "madhubanresort@somaiya.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Village Bori, Salkanpur Road, Rehti, Sehore",
    addressLocality: "Bhopal",
    addressRegion: "Madhya Pradesh",
    postalCode: "466446",
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: "23.2599",
    longitude: "77.4126",
  },
  amenityFeature: [
    {
      "@type": "LocationFeatureSpecification",
      name: "Eco-Friendly Accommodation",
      value: true,
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "Safari Tents",
      value: true,
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "Mud Houses",
      value: true,
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "Poolside Villas",
      value: true,
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "Glamping Tents",
      value: true,
    },
    {
      "@type": "LocationFeatureSpecification",
      name: "Camping Experience",
      value: true,
    },
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Accommodation Options",
    itemListElement: [
      {
        "@type": "Offer",
        name: "Safari Tent",
        description:
          "Eco-friendly safari tent stay near Bhopal with forest views, cane furniture, vanity, open-sky shower, and peaceful wilderness setting.",
        url: "https://www.madhubanecoretreat.com/stay-in-ratapani-tiger-reserve/safari-tent",
      },
      {
        "@type": "Offer",
        name: "Mud House",
        description:
          "Traditional Gond-inspired mud house stay in Ratapani with air-conditioned rooms, large verandas, and 360-degree rooftop views.",
        url: "https://www.madhubanecoretreat.com/stay-in-ratapani-tiger-reserve/mud-house-standard",
      },
      {
        "@type": "Offer",
        name: "Pool Side Villa",
        description:
          "Private poolside villa near Bhopal offering serene eco-pool views, sustainable interiors, and forest-side ambiance.",
        url: "https://www.madhubanecoretreat.com/stay-in-ratapani-tiger-reserve/pool-side-villa",
      },
      {
        "@type": "Offer",
        name: "Glamping Tent",
        description:
          "Boutique glamping stay near Bhopal with chic interiors, ensuite bathroom, private lawn area, and curated eco-amenities.",
        url: "https://www.madhubanecoretreat.com/stay-in-ratapani-tiger-reserve/glamping-tents",
      },
      {
        "@type": "Offer",
        name: "Camping Tent",
        description:
          "Eco-conscious night camping in Ratapani with dinner, breakfast, pool access and a secure camping area.",
        url: "https://www.madhubanecoretreat.com/stay-in-ratapani-tiger-reserve/camping-tent",
      },
    ],
  },
  sameAs: [
    "https://www.facebook.com/madhubanecoretreat",
    "https://www.instagram.com/madhubanecoretreat",
  ],
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Which is the best eco-friendly resort near Bhopal for a weekend stay?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Madhuban Eco Retreat is one of the top-rated eco-resorts near Bhopal, offering safari tents, mud houses, glamping tents, poolside villas and camping stays near Ratapani.",
      },
    },
    {
      "@type": "Question",
      name: "Do you offer safari tent stays near Bhopal?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Our eco-friendly Safari Tents near Ratapani offer forest views, king beds, Wi-Fi, solar-powered amenities, and an open-to-sky shower for a true wilderness experience.",
      },
    },
    {
      "@type": "Question",
      name: "Are mud houses available for booking in Ratapani?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Our Gond-inspired Mud Houses offer authentic architecture with modern amenities, organic orchard surroundings, and beautiful rooftop views.",
      },
    },
    {
      "@type": "Question",
      name: "Do you have private poolside villas?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Our Pool Side Villas feature eco-pool views, sustainable interiors, and peaceful surroundings—ideal for couples and families seeking a relaxing getaway near Bhopal.",
      },
    },
    {
      "@type": "Question",
      name: "Is camping allowed inside Ratapani Wildlife area?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Camping inside the protected sanctuary is not allowed. Our camping tents are set up in a secure camping area at Madhuban, on the edge of the forest.",
      },
    },
    {
      "@type": "Question",
      name: "Are your stays suitable for families?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Our Pool Side Villas, Glamping Tents, and Mud Houses are family-friendly with ample space, peaceful surroundings, and natural experiences.",
      },
    },
    {
      "@type": "Question",
      name: "How far is Madhuban Eco Retreat from Bhopal city?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Madhuban Eco Retreat is about an hour's drive from Bhopal, on the edge of Ratapani Tiger Reserve.",
      },
    },
  ],
};

const StayPage = () => {
  return (
    <>
      <SEO schemas={[withOrg(staySchema), faqSchema]} />
      <Stay />
    </>
  );
};

export default StayPage;

export const metadata = buildMetadata({
  title: "Stay in Ratapani | Safari Tents, Pool Villa & Mud Houses",
  description:
    `A resort in Ratapani Tiger Reserve near Bhopal — choose safari tents, mud houses, glamping or a private pool villa. From ${formatInr(lowestRegularRate())}/night with meals. Book direct.`,
  path: "/stay-in-ratapani-tiger-reserve",
  ogImage: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/logo/madhuban-og-social-1200x630.jpg",
  keywords: [
    "safari tent Ratapani",
    "glamping tent Ratapani",
    "mud villa Ratapani",
    "poolside villa near Bhopal",
    "Ratapani jungle lodge",
  ],
});
