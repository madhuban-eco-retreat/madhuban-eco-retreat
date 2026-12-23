"use client";

import React from "react";
import { waLink } from "@/lib/contact";
import Image from "@/common-components/smooth-image/SmoothImage";

export const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background with forest pattern overlay */}
      <Image
        src="https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/day-outing/madhuban-eco-retreat-forest-view-hero-section-1.avif"
        alt=""
        fill
        priority
        fetchPriority="high"
        sizes="(max-width: 768px) 75vh, 100vw"
        className="object-cover transition-transform duration-[10s] hover:scale-110"
      />
      <div className="absolute inset-0 forest-gradient" />

      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        <h1 className="bannerHeading   mb-8 leading-[1.1] text-white  primary-font-family ">
          Day Outing Near Bhopal at Madhuban Eco Retreat
        </h1>

        <p className="text-lg md:text-xl text-white max-w-2xl mx-auto mb-10 leading-relaxed ">
          Escape the city and immerse yourself in forest-side luxury. A day of
          rejuvenation awaits just outside Bhopal.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <a
            href={waLink("Hi, I'd like to book a day outing at Madhuban Eco Retreat. Date: ___, guests: ___")}
            target="_blank"
            rel="noopener noreferrer"
            data-link-location="cta"
            className=" sm:w-auto bg-primary-gray2 text-white px-8 py-4 rounded-full font-bold text-sm md:text-lg hover:bg-(--primary-gray2) inline-block text-center transition-all transform hover:scale-105 active:scale-95 "
          >
            Book Your Day Outing
          </a>
        </div>
      </div>
    </section>
  );
};
