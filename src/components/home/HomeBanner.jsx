"use client";
import { useEffect, useState } from "react";
import Image from "@/common-components/smooth-image/SmoothImage";
import BookingWidget from "../BookingWidget";

const heroSlides = [
  { image: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/banner/desktop/madhuban-eco-retreat-home-page-banner-tiger-image(1).jpg", alt: "Tiger at Ratapani Tiger Reserve near Madhuban Eco Retreat Bhopal", position: "object-top" },
  { image: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/banner/desktop/madhuban-eco-retreat-home-page-banner-aerial-view.jpg", alt: "Aerial view of Madhuban Eco Retreat near Ratapani Tiger Reserve Bhopal", position: "object-center" },
  { image: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/banner/desktop/madhuban-eco-retreat-home-page-banner-jungle-safari(1).jpg", alt: "Jungle safari at Ratapani Tiger Reserve near Madhuban Eco Retreat", position: "object-center" },
  { image: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/banner/desktop/madhuban-eco-retreat-home-page-banner-ratapani-forest-aerial-road.jpg", alt: "Ratapani forest aerial road view near Madhuban Eco Retreat Bhopal", position: "object-center" },
  { image: "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/home/banner/desktop/Madhuban_Eco_Retreat_3000x1688.jpg", alt: "Madhuban Eco Retreat lodge exterior at dusk, Ratapani Tiger Reserve, Bhopal", position: "object-center" },
];

export default function HomeBanner() {
  const [currentSlide, setCurrentSlide] = useState(0);
  // Slides are stacked in the viewport, so "lazy" alone would still fetch all
  // five large photos on first paint. Only the current slide and the one after
  // it are mounted; the rest are added as the slideshow reaches them.
  // `reached` is the furthest slide shown so far; a manual jump via the dots
  // simply mounts that slide on demand.
  const [reached, setReached] = useState(0);
  const isMounted = (index) => index <= reached + 1 || index === currentSlide;

  const goTo = (index) => {
    setCurrentSlide(index);
    setReached((r) => Math.max(r, index));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => {
        const next = (prev + 1) % heroSlides.length;
        setReached((r) => Math.max(r, next));
        return next;
      });
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <section className="relative h-[60vh] md:h-screen w-full overflow-hidden">
        {heroSlides.map((slide, index) => (
          <div key={index} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"}`}>
            {isMounted(index) && (
              <Image src={slide.image} alt={slide.alt} fill priority={index === 0} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} sizes="100vw" quality={90} className={`object-cover ${slide.position}`} />
            )}
            <div className="absolute inset-0 bg-[#3A3123]/15" />
          </div>
        ))}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex">
          {heroSlides.map((_, index) => (
            <button key={index} onClick={() => goTo(index)} className="flex h-6 min-w-6 items-center justify-center px-1" aria-label={`Go to slide ${index + 1}`}>
              <span className={`block h-2 rounded-full transition-all duration-300 ${index === currentSlide ? "bg-white w-6" : "bg-white/50 w-2"}`} />
            </button>
          ))}
        </div>
      </section>

      <section className="bg-[#FAF7F2] py-8 md:py-10 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="font-primary text-2xl md:text-3xl lg:text-4xl font-bold text-earth-brown mb-3 leading-tight">Jungle Resort Near Bhopal — Ratapani Tiger Reserve</h1>
          <p className="text-sm md:text-base text-charcoal/70 leading-relaxed max-w-3xl mx-auto">Madhuban Eco Retreat is a nature resort nestled in the heart of Ratapani Tiger Reserve, near Bhopal. Surrounded by ancient forests and wildlife, we offer an eco-luxury escape through safari tents, mud houses, glamping and poolside villas.</p>
        </div>
      </section>

      <div className="w-full relative z-30"><BookingWidget /></div>
    </>
  );
}
