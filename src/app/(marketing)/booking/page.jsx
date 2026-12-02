export const dynamic = "force-static";

import { buildMetadata } from "@/lib/seo";
import NewBooking from "@/components/booking/NewBooking";
import TariffSection from "@/components/tariff/TariffSection";
import SEO from "@/components/seo/Seo";

const schema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Resort in Ratapani | Book Your Eco-Luxury Jungle Stay",
  url: "https://www.madhubanecoretreat.com/booking",
  description:
    "Book a resort in Ratapani, on the edge of the Tiger Reserve near Bhopal — safari tents, mud houses, pool villas and more. Check prices and availability.",
  inLanguage: "en-IN",
  mainEntity: {
    "@type": "LodgingBusiness",
    name: "Madhuban Eco Retreat",
    url: "https://www.madhubanecoretreat.com/",
    logo: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/logo/madhuban-eco-retreat-bhopal-logo.png",
    telephone: "+91-9770558419",
    email: "madhubanresort@somaiya.com",
    address: {
      "@type": "PostalAddress",
      streetAddress:
        "Sarkanpur, Road, Dongri, Near Ratapani Wildlife Sanctuary",
      addressLocality: "Bhopal",
      addressRegion: "Madhya Pradesh",
      postalCode: "466446",
      addressCountry: "IN",
    },
    amenityFeature: [
      {
        "@type": "LocationFeatureSpecification",
        name: "Eco-friendly accommodations",
      },
      {
        "@type": "LocationFeatureSpecification",
        name: "Family-friendly rooms",
      },
      { "@type": "LocationFeatureSpecification", name: "Jungle views" },
    ],
  },
  potentialAction: {
    "@type": "ReserveAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://www.madhubanecoretreat.com/booking",
      actionPlatform: [
        "http://schema.org/DesktopWebPlatform",
        "http://schema.org/MobileWebPlatform",
      ],
    },
    result: {
      "@type": "LodgingReservation",
      name: "Madhuban Eco Retreat Booking",
    },
  },
  mainEntityOfPage: [
    {
      "@type": "Question",
      name: "How can I book a resort near Ratapani jungle?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Use our online booking portal for instant hotel in Ratapani online booking and secure your preferred dates.",
      },
    },
    {
      "@type": "Question",
      name: "What is the Madhuban Eco Retreat price?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Prices vary by room type. Check the portal for Ratapani resort price and seasonal offers.",
      },
    },
    {
      "@type": "Question",
      name: "Can I book a hotel near Ratapani for family stays?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, our family-friendly rooms are perfect for group stays and digital detox getaways.",
      },
    },
    {
      "@type": "Question",
      name: "Are there hotels near Ratapani Wildlife Sanctuary?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, Madhuban Eco Retreat is a top-rated eco-resort close to Ratapani, ideal for wildlife and nature enthusiasts.",
      },
    },
  ],
};

const BookingModal = () => {
  return (
    <>
      <SEO schemas={[schema]} />
      <NewBooking />
      <TariffSection />
    </>
  );
};

export const metadata = buildMetadata({
  title: "Book Your Stay | Madhuban Eco Retreat, Ratapani",
  description:
    "Check live availability and book safari tents, mud houses, glamping and pool villas in Ratapani Tiger Reserve. Best rates when you book direct, no booking fees.",
  path: "/booking",
  keywords: [
    "resort in ratapani",
    "resort near ratapani jungle",
    "ratapani resort price",
    "ratapani resort booking",
    "hotels near ratapani wildlife sanctuary",
    "hotel in ratapani online booking",
  ],
});

export default BookingModal;
