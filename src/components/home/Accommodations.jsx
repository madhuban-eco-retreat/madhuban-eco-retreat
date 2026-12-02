"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import Image from "@/common-components/smooth-image/SmoothImage";
import { rateCardRows, formatInr } from "@/lib/pricing/rate-card.mjs";

// The reveal animates position only, never opacity: gating opacity on
// whileInView ships the cards at opacity:0 and leaves the section blank if
// client JS fails. Animating `y` alone keeps the markup legible without JS.
const reveal = {
  hidden: { y: 24 },
  visible: { y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } };

/** "From ₹X / night" for 2 guests on the MAP plan, straight from the rate card. */
const MAP_FROM = Object.fromEntries(rateCardRows().map((r) => [r.slug, r.regular.MAP]));

// `slug` points each card at its detail page. Only the five slugs that exist
// in accommodationsData are used - mud-house-premium has no marketing page yet
// and would 404, so Mud Houses points at mud-house-standard.
const accommodations = [
  {
    title: "Safari Tent",
    slug: "safari-tent",
    focus: "50% 40%",
    image:
      "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/accommodations/madhuban-eco-retreat-safari-tent-exterior-image-home-page-card.jpg",
    alt: "Safari tent on a raised deck among the trees at Madhuban Eco Retreat, Ratapani",
    description:
      "Experience one of the most unique jungle stays near Bhopal with our eco-luxury safari tents featuring open-to-sky showers, forest views, and crafted cane interiors.",
  },
  {
    title: "Mud Houses",
    slug: "mud-house-standard",
    focus: "50% 45%",
    image:
      "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/accommodations/madhuban-eco-retreat-mud-house-exterior-image-home-page-card.jpg",
    alt: "Two-storey mud house with a tiled roof at Madhuban Eco Retreat, Ratapani",
    description:
      "Inspired by the Gond tribes, these mud cottages offer rustic charm and sustainable comfort — making them one of the most loved eco stays in Madhya Pradesh.",
  },
  {
    title: "Pool Side Villa",
    slug: "pool-side-villa",
    focus: "50% 60%",
    image:
      "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/accommodations/poolside-villa-madhuban-eco-retreat-home-page-card.jpg",
    alt: "Pool Side Villa - Madhuban Eco Retreat Bhopal",
    description:
      "For travelers seeking leisure and calm, our poolside villas combine scenic views, wellness-friendly spaces, and forest-side luxury.",
  },
  {
    title: "Glamping Tents",
    slug: "glamping-tents",
    focus: "50% 30%",
    image:
      "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/accommodations/madhuban-eco-retreat-glamping-tent-exterior-image-home-page-card.jpg",
    alt: "Glamping Tents - Madhuban Eco Retreat Bhopal",
    description:
      "Enjoy boutique-style glamping with chic décor, ensuite bathrooms, and private sit-outs — perfect for a stylish forest experience.",
  },
  {
    title: "Camping Tents",
    slug: "camping-tent",
    focus: "50% 55%",
    image:
      "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/accommodations/madhuban-camping-hammock-under-100kb.jpg",
    alt: "Camping tents and a hammock under the trees at Madhuban Eco Retreat, Ratapani",
    description:
      "Ideal for adventure seekers looking for a pure nature experience, our camping tents offer a peaceful, off-grid stay under starry skies.",
  },
];

const Accommodations = () => {
  return (
    <section className="bg-[#FAF7F2] py-16 md:py-24 px-5">
      <div className="max-w-[1240px] mx-auto">
        <motion.header
          className="text-center max-w-2xl mx-auto mb-12 md:mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={reveal}
        >
          <p className="font-body text-[12px] font-semibold uppercase tracking-[0.32em] text-brand-bronze">
            Our Accommodations
          </p>
          <h2 className="mt-4 font-primary text-[30px] md:text-[42px] leading-[1.15] text-earth-brown">
            Eco-Luxury Stays in the Heart of Ratapani
          </h2>
          <span className="block mx-auto mt-5 h-px w-16 bg-brand-bronze/60" aria-hidden="true" />
          <p className="mt-5 font-body text-base md:text-lg leading-relaxed text-charcoal/70">
            Every stay at Madhuban Eco Retreat is designed to bring you closer to the forest, without giving up comfort.
          </p>
        </motion.header>

        <motion.ul
          className="flex flex-wrap justify-center gap-x-6 lg:gap-x-8 gap-y-12"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={stagger}
        >
          {accommodations.map((item) => {
            const from = MAP_FROM[item.slug];
            return (
              <motion.li
                key={item.slug}
                variants={reveal}
                className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]"
              >
                <Link
                  href={`/stay-in-ratapani-tiger-reserve/${item.slug}`}
                  className="group block focus-visible:outline-none"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#E9DFD0] shadow-[0_18px_40px_-24px_rgba(58,49,35,0.55)] ring-1 ring-black/5 group-focus-visible:ring-2 group-focus-visible:ring-earth-brown">
                    <Image
                      src={item.image}
                      alt={item.alt}
                      fill
                      quality={85}
                      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 400px"
                      style={{ objectPosition: item.focus }}
                      className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" aria-hidden="true" />
                    {from ? (
                      <span className="absolute left-4 bottom-4 rounded-full bg-white/90 backdrop-blur px-3.5 py-1.5 font-body text-[12px] font-semibold tracking-wide text-earth-brown">
                        From {formatInr(from)} / night
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-6 font-primary text-[24px] md:text-[26px] leading-tight text-earth-brown">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 font-body text-[15px] leading-relaxed text-charcoal/70 line-clamp-2">
                    {item.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-3 font-body text-[12px] font-semibold uppercase tracking-[0.2em] text-brand-bronze">
                    Explore the stay
                    <span className="h-px w-8 bg-current transition-all duration-500 group-hover:w-14" aria-hidden="true" />
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>

        <div className="mt-14 md:mt-16 text-center">
          <Link
            href="/stay-in-ratapani-tiger-reserve"
            className="inline-flex items-center justify-center whitespace-nowrap h-12 px-7 md:px-9 rounded-full border border-earth-brown font-body text-[13px] md:text-[14px] font-semibold uppercase tracking-[0.12em] md:tracking-[0.16em] text-earth-brown hover:bg-earth-brown hover:text-[#FAF7F2] transition-colors duration-300"
          >
            Explore All Accommodations
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Accommodations;
