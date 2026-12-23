"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import Image from "@/common-components/smooth-image/SmoothImage";

/**
 * A poster image with a play button. The MP4 is not requested at all until
 * the visitor taps play, so long films (the intro and day-outing videos are
 * about 95 MB each) no longer download in the background on every visit.
 */
export default function ClickToPlayVideo({ src, poster, posterAlt, label = "Play video", className = "", sizes = "(max-width: 768px) 100vw, 50vw", priority = false, quality }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <video
        className={className}
        src={src}
        controls
        autoPlay
        playsInline
        preload="auto"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={label}
      className={`group relative block overflow-hidden cursor-pointer ${className}`}
    >
      <Image src={poster} alt={posterAlt} fill sizes={sizes} quality={quality} priority={priority} fetchPriority={priority ? "high" : "auto"} className="object-cover transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute inset-0 bg-[#3A3123]/20" aria-hidden="true" />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-16 h-16 rounded-full bg-warm-beige/90 text-earth-brown shadow-lg transition-transform duration-300 group-hover:scale-110">
        <Play className="w-7 h-7 ml-1" fill="currentColor" aria-hidden="true" />
      </span>
    </button>
  );
}
