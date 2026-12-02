import Link from "next/link";
import { ArrowRight, Car, IndianRupee, MapPin, MessageCircle, Sun, Trees } from "lucide-react";
import Image from "@/common-components/smooth-image/SmoothImage";
import { formatInr, lowestRegularRate, regularRate } from "@/lib/pricing/rate-card.mjs";
import { DAY_OUTING_RATE_PER_PERSON, LONG_STAY_DISCOUNT_RATE, LONG_STAY_MIN_NIGHTS } from "@/lib/pricing/config.mjs";
import { phone } from "@/utills/constants";

/**
 * /resorts-near-bhopal — the page for "resort near Bhopal" searches.
 *
 * Every price is read from the rate card (src/lib/pricing), so the page moves
 * with the tariff. Distances and inclusions repeat what the rest of the site
 * already states (about 60 km / 1 hour from Bhopal, day outing inclusions from
 * /day-outing). Server-rendered with no client JavaScript of its own; the FAQ
 * uses native <details> so it costs nothing to load.
 */

export const PAGE_URL = "https://www.madhubanecoretreat.com/resorts-near-bhopal";
const R2 = "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev";
const WHATSAPP = `https://wa.me/${phone}?text=${encodeURIComponent("Hi, I'd like to plan a stay at Madhuban Eco Retreat near Bhopal")}`;
const MAPS = "https://www.google.com/maps/place/?q=place_id:ChIJ8aTzfCu1fTkRYfqcfX7vLLg";

const HERO = `${R2}/home/banner/desktop/madhuban-eco-retreat-home-page-banner-aerial-view.jpg`;

const STAYS = [
  { slug: "safari-tent", name: "Safari Tent", img: `${R2}/stay/safari-tent/stay-at-safari-tent-madhuban-eco-retreat.avif`, line: "Canvas walls, a proper bed and the forest outside your door." },
  { slug: "pool-side-villa", name: "Pool Side Villa", img: `${R2}/stay/pool/pool-side-vila-madhuban-eco-retreat-bhopal.avif`, line: "Our only villa, with its own pool and forest views." },
  { slug: "mud-house-standard", name: "Mud House", img: `${R2}/stay/mud-house/mud-house-image-madhuban-eco-retreat-bhopal.avif`, line: "Cool earthen walls in the Gond style, with modern comforts." },
  { slug: "glamping-tents", name: "Glamping Tent", img: `${R2}/stay/glamping-tent/glamping-tent-madhuban-eco-retreat-bhopal.avif`, line: "Boutique tents and the lowest nightly rate at the retreat." },
  { slug: "camping-tent", name: "Camping Tent", img: `${R2}/stay/camping-tent/camping-tent-new-madhuban-eco-retreat-bhopal.avif`, line: "Simple tents for groups who want a night under the stars." },
];

const DO = [
  { href: "/ratapani-tiger-safari", title: "Ratapani tiger safari", text: "Jeep safaris into Ratapani Tiger Reserve, the forest at our doorstep." },
  { href: "/experiences/ratapani-hike-experience", title: "Ratapani hike", text: "A guided 12 km forest hike for groups of four or more." },
  { href: "/experiences/bird-watching-and-wilderness", title: "Bird watching", text: "Early-morning walks with guides across the reserve's edge." },
  { href: "/experiences/recreational-facilities", title: "Pool and activities", text: "Swimming pool, obstacle course and outdoor games." },
  { href: "/nearby-attractions", title: "Things to do near Bhopal", text: "Bhimbetka, Salkanpur Temple, Ginnorgarh Fort and Saru Maru Caves." },
];

const fromRate = formatInr(lowestRegularRate());
const dayOuting = formatInr(DAY_OUTING_RATE_PER_PERSON);
const longStayPct = Math.round(LONG_STAY_DISCOUNT_RATE * 100);

const FAQS = [
  {
    q: "How far is Madhuban Eco Retreat from Bhopal?",
    a: "About 60 km, roughly an hour's drive from Bhopal, on Salkanpur Road near Bori, Rehti, on the edge of Ratapani Tiger Reserve.",
  },
  {
    q: "What does a stay cost?",
    a: `Stays start at ${fromRate} a night for two guests with breakfast, lunch and dinner, before GST. Peak dates and long weekends cost more, and stays of ${LONG_STAY_MIN_NIGHTS} nights or more get ${longStayPct}% off the room rent outside peak dates.`,
  },
  {
    q: "Can we visit Madhuban for just a day?",
    a: `Yes. The day outing is ${dayOuting} per person plus GST and includes pool access, breakfast, lunch, nature walks and games.`,
  },
  {
    q: "Can we go on a tiger safari from the resort?",
    a: "Yes. Ratapani Tiger Reserve is right beside the retreat, and we arrange jungle safaris for guests. See the Ratapani tiger safari page for gates, timings and packages.",
  },
  {
    q: "How do I book?",
    a: "Book online with live availability on the booking page, or message us on WhatsApp and we will help you pick a stay.",
  },
];

export const SCHEMAS = [
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.madhubanecoretreat.com/" },
      { "@type": "ListItem", position: 2, name: "Resorts near Bhopal", item: PAGE_URL },
    ],
  },
];

const BTN = "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 font-primary font-medium transition-colors";

export default function ResortsNearBhopalPage() {
  return (
    <main className="bg-cream text-charcoal">
      {/* Hero */}
      <section className="relative h-[62vh] min-h-[420px] md:h-[78vh] w-full overflow-hidden">
        <Image src={HERO} alt="Aerial view of Madhuban Eco Retreat in the forest of Ratapani Tiger Reserve near Bhopal" fill priority quality={90} sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#3A3123]/80 via-[#3A3123]/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 px-4 pb-10 md:pb-16">
          <div className="max-w-6xl mx-auto text-white">
            <nav aria-label="Breadcrumb" className="text-sm mb-3 opacity-90">
              <Link href="/" className="hover:underline">Home</Link> <span aria-hidden="true">/</span> Resorts near Bhopal
            </nav>
            <h1 className="font-primary text-3xl md:text-5xl font-bold leading-tight max-w-3xl">
              Resort Near Bhopal in Ratapani Tiger Reserve
            </h1>
            <p className="mt-3 max-w-2xl text-base md:text-lg">
              Madhuban Eco Retreat is a jungle resort about an hour from Bhopal, with safari tents, a pool side villa, mud houses and glamping on the edge of Ratapani.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/booking" className={`${BTN} bg-warm-beige text-earth-brown hover:bg-white`}>
                Check availability <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${BTN} border border-white/70 text-white hover:bg-white/10`}>
                <MessageCircle size={18} aria-hidden="true" /> WhatsApp us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick facts */}
      <section className="px-4 -mt-6 md:-mt-10 relative z-10">
        <dl className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-px overflow-hidden rounded-2xl bg-earth-brown/15 shadow-lg">
          {[
            { Icon: Car, t: "From Bhopal", d: "About 1 hour, 60 km" },
            { Icon: IndianRupee, t: "Stays from", d: `${fromRate} / night, all meals` },
            { Icon: Sun, t: "Day outing", d: `${dayOuting} per person` },
            { Icon: Trees, t: "Next door", d: "Ratapani Tiger Reserve" },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="bg-white p-4 md:p-6">
              <dt className="flex items-center gap-2 text-sm text-charcoal/70">
                <Icon size={16} className="text-earth-brown" aria-hidden="true" /> {t}
              </dt>
              <dd className="mt-1 font-primary text-lg md:text-xl font-bold text-earth-brown">{d}</dd>
            </div>
          ))}
        </dl>
        <p className="max-w-6xl mx-auto mt-2 text-xs text-charcoal/60">Room rates are for two guests per night, before GST. Day outing is plus GST.</p>
      </section>

      {/* Why */}
      <section className="px-4 py-14 md:py-20">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 md:gap-14 items-start">
          <div>
            <h2 className="font-primary text-2xl md:text-4xl font-bold text-earth-brown leading-tight">A jungle resort close enough for a weekend</h2>
          </div>
          <div className="space-y-4 text-base md:text-lg leading-relaxed">
            <p>Most resorts near Bhopal sit on the edge of the city. Madhuban is in the forest itself: the stays look out over Ratapani Tiger Reserve, the food is cooked on site, and the evenings are quiet enough to hear the jungle.</p>
            <p>It is close enough for a one-night break or a day outing, and has enough to do for a long weekend: safaris, a guided hike, bird watching, the pool and day trips to Bhimbetka and Salkanpur.</p>
          </div>
        </div>
      </section>

      {/* Stays */}
      <section className="px-4 py-14 md:py-20 bg-warm-beige/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-primary text-2xl md:text-4xl font-bold text-earth-brown">Stays at our resort near Bhopal</h2>
          <p className="mt-2 max-w-2xl">Every rate includes breakfast, lunch and dinner for two guests.</p>
          <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {STAYS.map((s) => {
              let price = null;
              try {
                price = formatInr(regularRate(s.slug));
              } catch {
                price = null; // Camping has no published tariff.
              }
              return (
                <li key={s.slug} className="group overflow-hidden rounded-2xl bg-white shadow-sm">
                  <Link href={`/stay-in-ratapani-tiger-reserve/${s.slug}`} className="block">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Image src={s.img} alt={`${s.name} at Madhuban Eco Retreat near Bhopal`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <div className="p-5">
                      <h3 className="font-primary text-xl font-bold text-earth-brown">{s.name}</h3>
                      <p className="mt-1 text-sm text-charcoal/80">{s.line}</p>
                      <p className="mt-3 flex items-center justify-between text-sm">
                        <span className="font-bold text-earth-brown whitespace-nowrap">{price ? `From ${price} / night` : "Ask for rates"}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-earth-brown">View <ArrowRight size={16} aria-hidden="true" /></span>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Day outing */}
      <section className="px-4 py-14 md:py-20">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src={`${R2}/day-outing/package/pool-side-image-madhuban-eco-retreat-bhopal.avif`} alt="Pool at Madhuban Eco Retreat during a day outing near Bhopal" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
          </div>
          <div>
            <h2 className="font-primary text-2xl md:text-4xl font-bold text-earth-brown">Day outing near Bhopal</h2>
            <p className="mt-3 text-base md:text-lg leading-relaxed">Short on time? Spend the day instead: pool access, breakfast, lunch, nature walks and games for {dayOuting} per person plus GST.</p>
            <Link href="/day-outing" className={`${BTN} mt-6 bg-earth-brown text-warm-beige hover:bg-[rgb(132,116,85)]`}>
              See the day outing <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Things to do */}
      <section className="px-4 py-14 md:py-20 bg-[#3A3123] text-warm-beige">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-primary text-2xl md:text-4xl font-bold text-white">What to do during your stay</h2>
          <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DO.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="flex h-full flex-col rounded-2xl border border-warm-beige/25 p-5 hover:bg-white/5 transition-colors">
                  <span className="font-primary text-lg font-bold text-white">{d.title}</span>
                  <span className="mt-1 text-sm">{d.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Getting here */}
      <section className="px-4 py-14 md:py-20">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8">
          <div>
            <h2 className="font-primary text-2xl md:text-4xl font-bold text-earth-brown">Getting here from Bhopal</h2>
            <p className="mt-3 text-base md:text-lg leading-relaxed">Drive about an hour, around 60 km, towards Salkanpur. The retreat is at Village Bori on Salkanpur Road, Rehti, Dongri, Budhni, Madhya Pradesh 466446 (Google plus code QFWR+259).</p>
            <a href={MAPS} target="_blank" rel="noopener noreferrer" className={`${BTN} mt-6 border border-earth-brown text-earth-brown hover:bg-earth-brown/10`}>
              <MapPin size={18} aria-hidden="true" /> Open in Google Maps
            </a>
          </div>
          <div>
            <h2 className="font-primary text-2xl md:text-4xl font-bold text-earth-brown">Questions about our resort near Bhopal</h2>
            <div className="mt-4 divide-y divide-earth-brown/15 border-y border-earth-brown/15">
              {FAQS.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-primary text-lg font-bold text-earth-brown">
                    {f.q}
                    <span className="text-2xl leading-none transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-2 leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16">
        <div className="max-w-6xl mx-auto rounded-3xl bg-warm-beige p-8 md:p-12 text-center">
          <h2 className="font-primary text-2xl md:text-4xl font-bold text-earth-brown">Plan your escape from Bhopal</h2>
          <p className="mt-2">Stays from {fromRate} a night with all meals. Best rates when you book direct.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/booking" className={`${BTN} bg-earth-brown text-warm-beige hover:bg-[rgb(132,116,85)]`}>Book your stay</Link>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${BTN} border border-earth-brown text-earth-brown hover:bg-earth-brown/10`}>
              <MessageCircle size={18} aria-hidden="true" /> WhatsApp us
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
