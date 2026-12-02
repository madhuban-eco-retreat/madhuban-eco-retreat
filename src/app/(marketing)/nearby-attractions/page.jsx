export const dynamic = "force-static";
import { buildMetadata } from "@/lib/seo";
import NearbyAttractions from "@/components/nearbyAttractions/NearbyAttractions";
import SEO from "@/components/seo/Seo";

const attractionsSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Nearby Attractions Around Madhuban Eco Retreat",
  url: "https://www.madhubanecoretreat.com/nearby-attractions",
  itemListElement: [
    {
      "@type": "TouristAttraction",
      position: 1,
      name: "Ratapani Wildlife Sanctuary",
      description:
        "688 sq.km teak forest with tigers, leopards, wild dogs and rich biodiversity near Madhuban Eco Retreat.",
    },
    {
      "@type": "TouristAttraction",
      position: 2,
      name: "Ginnorgarh Tribal Fort",
      description:
        "1200 BC tribal hill fort located inside Ratapani Tiger Reserve with ancient structures and water bodies.",
    },
    {
      "@type": "TouristAttraction",
      position: 3,
      name: "Bhimbetka Rock Shelters",
      description:
        "UNESCO World Heritage prehistoric rock shelter site showcasing Paleolithic and Mesolithic era art.",
    },
    {
      "@type": "TouristAttraction",
      position: 4,
      name: "Satpura Tiger Reserve",
      description:
        "Prime wildlife reserve known for tigers, safaris, deep forests and rugged landscapes.",
    },
    {
      "@type": "TouristAttraction",
      position: 5,
      name: "Saru Maru Caves",
      description:
        "Ancient Buddhist caves and monastic site with Ashokan-era inscriptions.",
    },
    {
      "@type": "TouristAttraction",
      position: 6,
      name: "Narmada River Darshan",
      description:
        "Sethani Ghat, a historic 19th-century riverfront structure along the Narmada River.",
    },
    {
      "@type": "TouristAttraction",
      position: 7,
      name: "Salkanpur Devi Temple",
      description:
        "800-foot hilltop temple dedicated to Goddess Vindhyavasni Beejasan Devi.",
    },
  ],
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What are the best attractions near Madhuban Eco Retreat?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Top attractions include Ratapani Wildlife Sanctuary, Bhimbetka Rock Shelters, Ginnorgarh Fort, Saru Maru Caves, Salkanpur Temple and Satpura National Park.",
      },
    },
    {
      "@type": "Question",
      name: "Is Ratapani Wildlife Sanctuary worth visiting?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, Ratapani is known for rich biodiversity including tigers, leopards, hyenas and unique bird species.",
      },
    },
    {
      "@type": "Question",
      name: "Is Bhimbetka close to Madhuban Eco Retreat?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, Bhimbetka Rock Shelters are easily accessible and among the most recommended attractions nearby.",
      },
    },
  ],
};

const NearbyAttractionsPage = () => {
  return (
    <>
      <SEO schemas={[faqSchema, attractionsSchema]} />
      <NearbyAttractions />
    </>
  );
};

export default NearbyAttractionsPage;

export const metadata = buildMetadata({
  title: "Things to Do Near Bhopal | Places to Visit Near Ratapani",
  description:
    "Things to do near Bhopal: Ratapani Tiger Reserve, Bhimbetka, Ginnorgarh Fort, Saru Maru Caves, Salkanpur Temple and Satpura, all close to Madhuban Eco Retreat.",
  path: "/nearby-attractions",
  keywords: [
    "nearby attractions ratapani",
    "places to visit near bhopal",
    "attractions near madhuban eco retreat",
    "satpura nearby places",
    "bhimbetka near ratapani",
    "ginnorgarh fort trek",
    "saru maru caves mp",
    "narmada darshan mp",
  ],
});
